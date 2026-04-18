FROM node:24-alpine AS builder

WORKDIR /app

RUN apk add --no-cache bash openjdk17-jdk gradle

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
