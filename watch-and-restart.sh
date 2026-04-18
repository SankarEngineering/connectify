#!/bin/bash

while true; do
    git fetch origin

    LOCAL=$(git rev-parse HEAD)
    ORIGIN=$(git rev-parse origin/$(git branch --show-current))

    if [ "$LOCAL" != "$ORIGIN" ]; then
        echo "New changes detected, pulling and restarting services..."
        git pull origin
        podman compose up -d
    else
        echo "No changes detected"
    fi

    sleep 30
done