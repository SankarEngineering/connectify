# ---------- Build stage ----------
# Compiles the Spring Boot fat jar so the runtime image never needs Gradle.
# The official Gradle image is used instead of the wrapper because *.gradle.org
# is not always reachable from inside the build container; Maven Central is.
FROM docker.io/library/gradle:9.2.1-jdk17 AS builder

WORKDIR /build

# Keep the build JVM bounded so it fits alongside the other services in a small VM.
ENV GRADLE_OPTS="-Dorg.gradle.jvmargs=-Xmx640m -Dorg.gradle.daemon=false"

# Warm the dependency cache before the sources are copied so source-only
# edits do not force a full re-download.
COPY build.gradle settings.gradle ./
RUN gradle --no-daemon dependencies --configuration runtimeClasspath > /dev/null 2>&1 || true

COPY src src
RUN gradle --no-daemon clean bootJar -x test \
    && cp build/libs/*.jar /build/app.jar

# ---------- Runtime stage ----------
FROM docker.io/amazoncorretto:17-alpine-jdk

WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=builder --chown=appuser:appgroup /build/app.jar /app/app.jar

USER appuser

EXPOSE 8080

# Heap is sized from the container limit rather than the host's total RAM.
ENV JAVA_OPTS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -XX:MaxMetaspaceSize=192m"

# Set JAVA_DEBUG_OPTS (see .env.example) to attach a remote debugger on 5005.
# Empty by default so normal runs carry no debug agent.
ENV JAVA_DEBUG_OPTS=""

EXPOSE 5005

HEALTHCHECK --interval=30s --timeout=10s --start-period=90s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS $JAVA_DEBUG_OPTS -jar /app/app.jar"]
