# Hotspot Framework

## Purpose

Define how EDIS identifies, ranks, and prioritizes enforcement hotspots.

---

## What Is A Hotspot?

A hotspot is a geographic area exhibiting recurring parking-related violations that require enforcement intervention.

---

## Why Hotspots Matter

Traffic authorities have limited resources.

Hotspots help prioritize:

- Officer deployment
- Tow truck allocation
- Mobile enforcement units

---

## Risk Dimensions

### Violation Frequency

How often violations occur.

### Recurrence

How consistently violations reappear.

### Vehicle Impact

Impact based on vehicle composition.

### Spatial Importance

Importance of the affected area.

### Enforcement Load

Burden on the responsible police station.

---

## Risk Categories

Low

Medium

High

Critical

---

## Future Extensions

- Congestion Impact
- Event Awareness
- Real-Time Traffic Signals
- Dynamic Resource Allocation

## Initial Risk Score

Risk Score =
40% Violation Frequency

- 30% Recurrence
- 20% Vehicle Impact
- 10% Police Station Load

## Enforcement Zone Definition

An Enforcement Zone is defined as a spatially aggregated area created by rounding latitude and longitude coordinates to three decimal places.

This approach reduces GPS noise while preserving operational locality.

Current Dataset:

- Raw Coordinates: 209,129
- Enforcement Zones: 7,814

## Vehicle Impact Weights

Two-Wheelers (Scooter, Motorcycle) = 1

Passenger Auto = 2

Cars, Maxi-Cabs = 3

Goods Vehicles, LGV = 4

Buses, HGV, Lorries = 5

Larger vehicles occupy more road space and therefore have a greater congestion impact when parked illegally.

## Impact Score

Impact Score estimates operational burden created by violations.

Current Formula:

Impact Score =
Sum(Vehicle Weight)

Future Formula:

Impact Score =
Vehicle Impact

- Violation Severity
- Road Importance
- Police Station Load
