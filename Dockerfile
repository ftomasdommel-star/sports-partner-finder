FROM --platform=linux/amd64 node:22-bookworm

WORKDIR /testbed

RUN chmod -R 777 /testbed
