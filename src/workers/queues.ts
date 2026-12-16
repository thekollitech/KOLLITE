import { Queue } from "bullmq";
import IORedis from "ioredis";

export const QUEUE_NAMES = {
  agentExecution: "kollite-agent-execution",
  scheduledResponsibilities: "kollite-scheduled-responsibilities",
  backgroundDelegation: "kollite-background-delegation",
  notifications: "kollite-notifications",
  recoveryDlq: "kollite-recovery-dlq"
} as const;

let sharedConnection: IORedis | null = null;

export function getRedisConnection(): IORedis | null {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return null;
  if (!sharedConnection) {
    sharedConnection = new IORedis(redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false
    });
  }
  return sharedConnection;
}

export function createKolliteQueues() {
  const connection = getRedisConnection();
  if (!connection) return null;

  const defaultJobOptions = {
    attempts: 3,
    backoff: { type: "exponential" as const, delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: false
  };

  return {
    agentExecution: new Queue(QUEUE_NAMES.agentExecution, { connection, defaultJobOptions }),
    scheduledResponsibilities: new Queue(QUEUE_NAMES.scheduledResponsibilities, {
      connection,
      defaultJobOptions
    }),
    backgroundDelegation: new Queue(QUEUE_NAMES.backgroundDelegation, {
      connection,
      defaultJobOptions
    }),
    notifications: new Queue(QUEUE_NAMES.notifications, { connection, defaultJobOptions }),
    recoveryDlq: new Queue(QUEUE_NAMES.recoveryDlq, { connection })
  };
}

export async function closeKolliteQueues(
  queues: ReturnType<typeof createKolliteQueues>
): Promise<void> {
  if (queues) {
    await Promise.all(Object.values(queues).map((q) => q.close()));
  }
  if (sharedConnection) {
    const conn = sharedConnection;
    sharedConnection = null;
    await conn.quit().catch(() => conn.disconnect());
  }
}
