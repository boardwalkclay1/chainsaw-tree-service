#include <ESP8266WiFi.h>
#include <espnow.h>

// =========================
// PINS
// =========================

#define IR_POWER_PIN D0

#define PHONE_SENSOR D1
#define KEYS_SENSOR D2
#define WALLET_SENSOR D5

#define GREEN_LED D3
#define RED_LED D4

#define PHONE_LED D6
#define KEYS_LED D7
#define WALLET_LED D8

#define RADAR_PIN D9

// =========================
// DISPLAY SETTINGS
// =========================

const unsigned long DISPLAY_TIMEOUT = 20000;

unsigned long lastMotionTime = 0;
unsigned long lastSend = 0;
unsigned long lastBlink = 0;

bool displayActive = true;
bool blinkState = false;
bool alertMode = false;

// =========================
// ESP NOW STRUCT
// =========================

typedef struct
{
  bool phoneHome;
  bool keysHome;
  bool walletHome;
  bool alertMode;
} DepartureData;

DepartureData data;

// REPLACE WITH DOOR ESP MAC

uint8_t doorAddress[] =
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
    memcpy(&data,
           incomingData,
           sizeof(data));

    alertMode = data.alertMode;

    if(alertMode)
    {
      displayActive = true;
      lastMotionTime = millis();
    }
  }
}

// =========================
// SEND CALLBACK
// =========================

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

  pinMode(IR_POWER_PIN, OUTPUT);

  pinMode(PHONE_SENSOR, INPUT_PULLUP);
  pinMode(KEYS_SENSOR, INPUT_PULLUP);
  pinMode(WALLET_SENSOR, INPUT_PULLUP);

  pinMode(PHONE_LED, OUTPUT);
  pinMode(KEYS_LED, OUTPUT);
  pinMode(WALLET_LED, OUTPUT);

  pinMode(GREEN_LED, OUTPUT);
  pinMode(RED_LED, OUTPUT);

  pinMode(RADAR_PIN, INPUT);

  WiFi.mode(WIFI_STA);

  if(esp_now_init() != 0)
  {
    Serial.println("ESPNow Failed");
    return;
  }

  esp_now_set_self_role(
      ESP_NOW_ROLE_COMBO);

  esp_now_register_send_cb(
      onSent);

  esp_now_register_recv_cb(
      onReceive);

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

  bool phoneTaken = !phoneHome;
  bool keysTaken  = !keysHome;
  bool walletTaken = !walletHome;

  if(displayActive &&
     millis() - lastMotionTime >
     DISPLAY_TIMEOUT)
  {
    displayActive = false;
  }

  // =========================
  // COMPLETE STATE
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
  // ALERT MODE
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

      digitalWrite(
        WALLET_LED,
        walletHome ?
        blinkState :
        HIGH);
    }
    else
    {
      digitalWrite(PHONE_LED, LOW);
      digitalWrite(KEYS_LED, LOW);
      digitalWrite(WALLET_LED, LOW);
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

      digitalWrite(
        WALLET_LED,
        walletTaken);
    }
    else
    {
      digitalWrite(PHONE_LED, LOW);
      digitalWrite(KEYS_LED, LOW);
      digitalWrite(WALLET_LED, LOW);
    }
  }

  // =========================
  // SEND STATUS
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
