/*
 * WATERLLOYD ESP32 Water Quality Monitoring Firmware
 * Logic for pH, TDS, Turbidity, and Temperature.
 * Direct Firestore REST API Integration.
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <time.h>
#include <math.h>

// WiFi Configuration
const char* ssid = "oplus";
const char* password = "begg5857";

// Firestore Configuration
const char* serverUrl = "https://firestore.googleapis.com/v1/projects/gen-lang-client-0924639114/databases/ai-studio-2d39c84a-dd9c-44b5-9884-bbedcee305d4/documents/waterReadings?key=AIzaSyAaslmVF37b-7rn60RTCoAIWrs7EFMuerk";

// Device Settings
const char* deviceUsername = "Demo 121";
const double deviceLat = 23.790528;
const double deviceLon = 90.388361;

// Pin Definitions
#define ONE_WIRE_BUS 4
#define PH_PIN 32
#define TDS_PIN 33
#define TURBIDITY_PIN 34

OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature sensors(&oneWire);

void setup() {
  Serial.begin(115200);
  
  // Initialize Sensors
  sensors.begin();
  
  // Connect to WiFi
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(1000);
    Serial.println("Connecting to WiFi...");
  }
  Serial.println("Connected to WiFi");
  
  // Sync Time
  configTime(0, 0, "pool.ntp.org");
}

String getISOTime() {
  time_t now;
  time(&now);
  struct tm timeinfo;
  gmtime_r(&now, &timeinfo);
  char buf[25];
  strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%SZ", &timeinfo);
  return String(buf);
}

void loop() {
  Serial.println("\n--- Starting Sampling Cycle ---");
  double tPH = 0, tTDS = 0, tTurb = 0, tTemp = 0;
  
  for(int i = 0; i < 60; i++) {
    sensors.requestTemperatures();
    tTemp += sensors.getTempCByIndex(0);
    int pR = analogRead(PH_PIN);
    double pV = (pR * (3.3/4095.0)) * 2.0;
    tPH += (-5.70 * pV + 21.34);
    int dR = analogRead(TDS_PIN);
    double dV = dR * (3.3/4095.0);
    tTDS += (133.42 * pow(dV, 3) - 255.86 * pow(dV, 2) + 857.39 * dV) * 0.5;
    int bR = analogRead(TURBIDITY_PIN);
    double bV = (bR * (3.3/4095.0)) * 2.0;
    tTurb += (-1120.4 * (bV * bV) + 5742.3 * bV - 4352.9);
    delay(1000);
    if(i % 10 == 0) Serial.print(".");
  }

  double score = constrain(100.0 - (abs(7.0 - (tPH/60.0))*10), 0, 100);

  String json = "{ \"fields\": {";
  json += "\"username\": { \"stringValue\": \"" + String(deviceUsername) + "\" },";
  json += "\"lat\": { \"doubleValue\": " + String(deviceLat, 6) + " },";
  json += "\"lon\": { \"doubleValue\": " + String(deviceLon, 6) + " },";
  json += "\"ph\": { \"doubleValue\": " + String(tPH/60.0, 2) + " },";
  json += "\"tds\": { \"doubleValue\": " + String(tTDS/60.0, 2) + " },";
  json += "\"turbidity\": { \"doubleValue\": " + String(tTurb/60.0, 2) + " },";
  json += "\"temperature\": { \"doubleValue\": " + String(tTemp/60.0, 2) + " },";
  json += "\"qualityScore\": { \"doubleValue\": " + String(score, 2) + " },";
  json += "\"visibility\": { \"stringValue\": \"public\" },";
  json += "\"createdAt\": { \"stringValue\": \"" + getISOTime() + "\" }";
  json += "} }";

  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");
    int httpResponseCode = http.POST(json);
    Serial.println("\nResponse Code: " + String(httpResponseCode));
    if(httpResponseCode == 200) Serial.println("Live Monitoring Active!");
    else Serial.println("Error details: " + http.getString());
    http.end();
  }
  delay(10000); // Wait 10s before next min-cycle
}
