#include <ESP8266WiFi.h>
#include <espnow.h>

// =========================
// PINS
// =========================

#define IR_POWER_PIN D0

#define PHONE_SENSOR D1
#define KEYS_SENSOR D2
#define WALLET_SENSOR D5

#define RADAR_PIN D4

#define GREEN_LED D6
#define RED_LED D7

#define PHONE_LED D8
#define KEYS_LED D3
#define WALLET_LED A0   // REMOVE IF USING DIGITAL SENSOR

// =========================
// SETTINGS
// =========================

const unsigned long DISPLAY_TIMEOUT = 20000;

unsigned long lastMotionTime = 0;
unsigned long lastSend = 0;
unsigned long lastBlink = 0;

bool displayActive = true;
bool blinkState = false;
bool alertMode = false;

// =========================
// ESP-NOW STRUCT
// =========================

typedef struct
{
    bool phoneHome;
    bool keysHome;
    bool walletHome;
    bool alertMode;
}
DepartureData;

DepartureData incomingData;

// =========================
// REPLACE WITH DOOR MAC
// =========================

uint8_t doorAddress[] =
{
    0xAA,0xBB,0xCC,
    0xDD,0xEE,0xFF
};

// =========================
// CALLBACKS
// =========================

void onReceive(uint8_t *mac,
               uint8_t *data,
               uint8_t len)
{
    if(len == sizeof(DepartureData))
    {
        memcpy(
            &incomingData,
            data,
            sizeof(incomingData));

        alertMode =
            incomingData.alertMode;

        if(alertMode)
        {
            displayActive = true;
            lastMotionTime = millis();
        }
    }
}

void onSent(uint8_t *mac,
            uint8_t sendStatus)
{
}

// =========================
// SETUP
// =========================

void setup()
{
    Serial.begin(115200);

    delay(1000);

    Serial.println();
    Serial.println("TABLE STARTED");

    pinMode(IR_POWER_PIN, OUTPUT);

    pinMode(PHONE_SENSOR, INPUT_PULLUP);
    pinMode(KEYS_SENSOR, INPUT_PULLUP);
    pinMode(WALLET_SENSOR, INPUT_PULLUP);

    pinMode(RADAR_PIN, INPUT);

    pinMode(GREEN_LED, OUTPUT);
    pinMode(RED_LED, OUTPUT);

    pinMode(PHONE_LED, OUTPUT);
    pinMode(KEYS_LED, OUTPUT);

    WiFi.mode(WIFI_STA);

    if(esp_now_init() != 0)
    {
        Serial.println("ESP-NOW FAILED");
        return;
    }

    Serial.println("ESP-NOW READY");

    esp_now_set_self_role(
        ESP_NOW_ROLE_COMBO);

    esp_now_register_recv_cb(
        onReceive);

    esp_now_register_send_cb(
        onSent);

    esp_now_add_peer(
        doorAddress,
        ESP_NOW_ROLE_COMBO,
        1,
        NULL,
        0);

    lastMotionTime = millis();
}

// =========================
// LOOP
// =========================

void loop()
{
    bool motionDetected =
        digitalRead(RADAR_PIN);

    if(motionDetected)
    {
        displayActive = true;
        lastMotionTime = millis();
    }

    digitalWrite(IR_POWER_PIN, HIGH);

    delay(2);

    bool phoneHome =
        digitalRead(PHONE_SENSOR) == LOW;

    bool keysHome =
        digitalRead(KEYS_SENSOR) == LOW;

    bool walletHome =
        digitalRead(WALLET_SENSOR) == LOW;

    digitalWrite(IR_POWER_PIN, LOW);

    bool allHome =
        phoneHome &&
        keysHome &&
        walletHome;

    bool allGone =
        !phoneHome &&
        !keysHome &&
        !walletHome;

    bool complete =
        allHome ||
        allGone;

    bool phoneTaken =
        !phoneHome;

    bool keysTaken =
        !keysHome;

    bool walletTaken =
        !walletHome;

    if(displayActive &&
       millis() - lastMotionTime >
       DISPLAY_TIMEOUT)
    {
        displayActive = false;
    }

    // =========================
    // GREEN / RED
    // =========================

    if(displayActive)
    {
        digitalWrite(
            GREEN_LED,
            complete);

        digitalWrite(
            RED_LED,
            !complete);
    }
    else
    {
        digitalWrite(
            GREEN_LED,
            LOW);

        digitalWrite(
            RED_LED,
            LOW);
    }

    // =========================
    // ALERT FLASH MODE
    // =========================

    if(alertMode)
    {
        if(millis() - lastBlink > 300)
        {
            blinkState = !blinkState;
            lastBlink = millis();
        }

        if(displayActive)
        {
            digitalWrite(
                PHONE_LED,
                phoneHome ?
                blinkState :
                HIGH);

            digitalWrite(
                KEYS_LED,
                keysHome ?
                blinkState :
                HIGH);
        }
    }
    else
    {
        if(displayActive)
        {
            digitalWrite(
                PHONE_LED,
                phoneTaken);

            digitalWrite(
                KEYS_LED,
                keysTaken);
        }
        else
        {
            digitalWrite(
                PHONE_LED,
                LOW);

            digitalWrite(
                KEYS_LED,
                LOW);
        }
    }

    // =========================
    // DEBUG
    // =========================

    static unsigned long lastDebug = 0;

    if(millis() - lastDebug > 1000)
    {
        Serial.print("PHONE=");
        Serial.print(phoneHome);

        Serial.print(" KEYS=");
        Serial.print(keysHome);

        Serial.print(" WALLET=");
        Serial.print(walletHome);

        Serial.print(" COMPLETE=");
        Serial.println(complete);

        lastDebug = millis();
    }

    // =========================
    // SEND TO DOOR UNIT
    // =========================

    if(millis() - lastSend > 500)
    {
        DepartureData outgoing;

        outgoing.phoneHome =
            phoneHome;

        outgoing.keysHome =
            keysHome;

        outgoing.walletHome =
            walletHome;

        outgoing.alertMode =
            false;

        esp_now_send(
            doorAddress,
            (uint8_t *)&outgoing,
            sizeof(outgoing));

        lastSend = millis();
    }
}
