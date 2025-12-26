package com.sankar.core.domain.port.output;

import org.json.JSONObject;

public interface MessagePort {

    void saveMessage(JSONObject message);
}
