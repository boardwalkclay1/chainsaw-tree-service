#include <ESP8266WiFi.h>
#include <espnow.h>

// =========================
// DOOR UNIT PINS
// =========================

#define PIR_PIN D1

#define PHONE_LED D2
#define KEYS_LED D5
#define WALLET_LED D6

#define GREEN_LED D7
#define RED_LED D8

#define BUZZER D3

// =========================
// DISPLAY SETTINGS
// =========================

const unsigned long DISPLAY_TIMEOUT = 20000;

unsigned long lastMotionTime = 0;
unsigned long lastBeep = 0;
unsigned long lastFlash = 0;

bool displayActive = true;
bool redState = false;

// =========================
// ESP-NOW DATA
// =========================

typedef struct
{
    bool phoneHome;
    bool keysHome;
    bool walletHome;
    bool alertMode;
}
DepartureData;

DepartureData data;

// =========================
// REPLACE WITH TABLE MAC
// =========================

uint8_t tableAddress[] =
{
    0xAA,0xBB,0xCC,
    0xDD,0xEE,0xFF
};

// =========================
// RECEIVE CALLBACK
// =========================

void onReceive(uint8_t *mac,
               uint8_t *incomingData,
               uint8_t len)
{
    if(len == sizeof(DepartureData))
    {
        memcpy(
            &data,
            incomingData,
            sizeof(data));
    }
}

// =========================
// SEND ALERT TO TABLE
// =========================

void sendAlert(bool state)
{
    DepartureData outgoing;

    outgoing.phoneHome =
        data.phoneHome;

    outgoing.keysHome =
        data.keysHome;

    outgoing.walletHome =
        data.walletHome;

    outgoing.alertMode =
        state;

    esp_now_send(
        tableAddress,
        (uint8_t *)&outgoing,
        sizeof(outgoing));
}

// =========================
// DOUBLE BEEP
// =========================

void doubleBeep()
{
    tone(BUZZER, 2500);
    delay(100);
    noTone(BUZZER);

    delay(120);

    tone(BUZZER, 2500);
    delay(100);
    noTone(BUZZER);
}

// =========================
// SETUP
// =========================

void setup()
{
    Serial.begin(115200);

    delay(1000);

    Serial.println();
    Serial.println("DOOR STARTED");

    pinMode(PIR_PIN, INPUT);

    pinMode(PHONE_LED, OUTPUT);
    pinMode(KEYS_LED, OUTPUT);
    pinMode(WALLET_LED, OUTPUT);

    pinMode(GREEN_LED, OUTPUT);
    pinMode(RED_LED, OUTPUT);

    pinMode(BUZZER, OUTPUT);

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

    esp_now_add_peer(
        tableAddress,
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
    bool motion =
        digitalRead(PIR_PIN);

    if(motion)
    {
        displayActive = true;
        lastMotionTime = millis();
    }

    bool phoneTaken =
        !data.phoneHome;

    bool keysTaken =
        !data.keysHome;

    bool walletTaken =
        !data.walletHome;

    bool allHome =
        data.phoneHome &&
        data.keysHome &&
        data.walletHome;

    bool allGone =
        !data.phoneHome &&
        !data.keysHome &&
        !data.walletHome;

    bool complete =
        allHome ||
        allGone;

    if(displayActive &&
       millis() - lastMotionTime >
       DISPLAY_TIMEOUT)
    {
        displayActive = false;
    }

    // =========================
    // BLUE LEDs
    // =========================

    if(displayActive)
    {
        digitalWrite(
            PHONE_LED,
            phoneTaken);

        digitalWrite(
            KEYS_LED,
            keysTaken);

        digitalWrite(
            WALLET_LED,
            walletTaken);
    }
    else
    {
        digitalWrite(
            PHONE_LED,
            LOW);

        digitalWrite(
            KEYS_LED,
            LOW);

        digitalWrite(
            WALLET_LED,
            LOW);
    }

    // =========================
    // GREEN LED
    // =========================

    if(displayActive)
    {
        digitalWrite(
            GREEN_LED,
            complete);
    }
    else
    {
        digitalWrite(
            GREEN_LED,
            LOW);
    }

    // =========================
    // DEPARTURE CHECK
    // =========================

    if(motion && !allGone)
    {
        sendAlert(true);

        if(millis() - lastFlash > 250)
        {
            redState = !redState;
            lastFlash = millis();
        }

        digitalWrite(
            RED_LED,
            redState);

        if(millis() - lastBeep > 5000)
        {
            doubleBeep();

            lastBeep = millis();
        }
    }
    else
    {
        sendAlert(false);

        if(displayActive)
        {
            digitalWrite(
                RED_LED,
                !complete);
        }
        else
        {
            digitalWrite(
                RED_LED,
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
        Serial.print(data.phoneHome);

        Serial.print(" KEYS=");
        Serial.print(data.keysHome);

        Serial.print(" WALLET=");
        Serial.print(data.walletHome);

        Serial.print(" COMPLETE=");
        Serial.println(complete);

        lastDebug = millis();
    }
}
