FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    xvfb x11vnc websockify novnc fluxbox xdotool scrot \
    nodejs npm ca-certificates && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /opt/kollite-computer
COPY server.mjs ./server.mjs

ENV DISPLAY=:99
EXPOSE 6080 7070

CMD sh -c "Xvfb :99 -screen 0 1280x800x24 & sleep 1 && fluxbox & x11vnc -display :99 -forever -nopw -shared -rfbport 5900 & websockify --web=/usr/share/novnc 6080 localhost:5900 & node server.mjs"
