FROM docker.io/eclipse-temurin:17-jdk-alpine AS builder

WORKDIR /app

RUN apk add --no-cache curl bash git
RUN curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
ENV NVM_DIR="/root/.nvm"
RUN . "$NVM_DIR/nvm.sh" && nvm install 24 && nvm alias default 24
RUN ln -sf "$NVM_DIR/versions/node/$(ls $NVM_DIR/versions/node)/bin/node" /usr/local/bin/node
RUN ln -sf "$NVM_DIR/versions/node/$(ls $NVM_DIR/versions/node)/bin/npm" /usr/local/bin/npm

COPY gradle gradle
COPY gradlew build.gradle settings.gradle ./
COPY src src
COPY build-ui.sh .

RUN chmod +x gradlew build-ui.sh
RUN ./gradlew bootJar --no-daemon

FROM docker.io/eclipse-temurin:17-jre-alpine

WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=builder /app/build/libs/*.jar app.jar

RUN chown -R appuser:appgroup /app

USER appuser

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["java", "-jar", "app.jar"]
