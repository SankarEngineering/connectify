# Packages an already-built jar. Run ./gradlew bootJar before building this
# image -- the build is deliberately not done here, so the image stays small
# and does not need to reach services.gradle.org from inside the builder.
FROM docker.io/amazoncorretto:17-alpine-jdk

WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# bootJar produces a single artifact in build/libs; .dockerignore re-includes
# it, since build/ and *.jar are otherwise excluded.
COPY --chown=appuser:appgroup build/libs/*.jar /app/app.jar

USER appuser

EXPOSE 8080

# Heap is sized from the container limit rather than the host's total RAM.
ENV JAVA_OPTS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -XX:MaxMetaspaceSize=192m"

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
