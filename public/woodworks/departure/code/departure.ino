#include <ESP8266WiFi.h>
#include <espnow.h>

#define PIR_PIN D1

#define PHONE_LED D2
#define KEYS_LED D5
#define WALLET_LED D6

#define GREEN_LED D7
#define RED_LED D8

#define BUZZER D3

typedef struct
{
  bool phoneHome;
  bool keysHome;
  bool walletHome;
  bool alertMode;
} DepartureData;

DepartureData data;

uint8_t tableAddress[] =
{
  0xAA,0xBB,0xCC,
  0xDD,0xEE,0xFF
};

unsigned long lastBeep = 0;
unsigned long lastFlash = 0;

bool redState = false;

void onReceive(uint8_t *mac, uint8_t *incomingData, uint8_t len)
{
  memcpy(&data, incomingData, sizeof(data));
}

void setup()
{
  Serial.begin(115200);

  pinMode(PIR_PIN, INPUT);

  pinMode(PHONE_LED, OUTPUT);
  pinMode(KEYS_LED, OUTPUT);
  pinMode(WALLET_LED, OUTPUT);

  pinMode(GREEN_LED, OUTPUT);
  pinMode(RED_LED, OUTPUT);

  pinMode(BUZZER, OUTPUT);

  WiFi.mode(WIFI_STA);

  if (esp_now_init() != 0)
  {
    Serial.println("ESPNow Error");
    return;
  }

  esp_now_set_self_role(ESP_NOW_ROLE_COMBO);

  esp_now_register_recv_cb(onReceive);

  esp_now_add_peer(
    tableAddress,
    ESP_NOW_ROLE_COMBO,
    1,
    NULL,
    0
  );
}

void sendAlert(bool state)
{
  DepartureData outgoing;

  outgoing.phoneHome = data.phoneHome;
  outgoing.keysHome = data.keysHome;
  outgoing.walletHome = data.walletHome;
  outgoing.alertMode = state;

  esp_now_send(
    tableAddress,
    (uint8_t *)&outgoing,
    sizeof(outgoing)
  );
}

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

void loop()
{
  bool phoneTaken =
      !data.phoneHome;

  bool keysTaken =
      !data.keysHome;

  bool walletTaken =
      !data.walletHome;

  digitalWrite(PHONE_LED, phoneTaken);
  digitalWrite(KEYS_LED, keysTaken);
  digitalWrite(WALLET_LED, walletTaken);

  bool allHome =
      data.phoneHome &&
      data.keysHome &&
      data.walletHome;

  bool allGone =
      !data.phoneHome &&
      !data.keysHome &&
      !data.walletHome;

  bool complete =
      allHome || allGone;

  digitalWrite(GREEN_LED, complete);

  bool motion =
      digitalRead(PIR_PIN);

  if(motion && !allGone)
  {
    if(millis() - lastFlash > 250)
    {
      redState = !redState;
      lastFlash = millis();
    }

    digitalWrite(RED_LED, redState);

    sendAlert(true);

    if(millis() - lastBeep > 5000)
    {
      doubleBeep();
      lastBeep = millis();
    }
  }
  else
  {
    sendAlert(false);

    digitalWrite(RED_LED, !complete);
  }
}
