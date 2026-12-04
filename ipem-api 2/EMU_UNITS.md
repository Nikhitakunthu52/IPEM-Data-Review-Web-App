# EMU electrical telemetry: units stored in InfluxDB

The tables below show the units currently stored in InfluxDB and how to convert
those stored values to conventional display units.

## Database: `waveform`

Each measurement below stores its numeric reading in the field `value`.

| InfluxDB measurement | Field | Stored unit or scaling | Conversion for display |
| --- | --- | --- | --- |
| `Voltage` | `value` | Millivolts (mV) | Divide by 1,000 for V |
| `Current` | `value` | Milliamperes (mA) | Divide by 1,000 for A |
| `Power` | `value` | Milliwatts (mW), active power | Divide by 1,000 for W |
| `Reactive_Power` | `value` | Millivolt-amperes reactive (mvar) | Divide by 1,000 for var |
| `Apparent_Power` | `value` | Millivolt-amperes (mVA) | Divide by 1,000 for VA |
| `Power_Factor` | `value` | Power-factor ratio multiplied by 1,000 | Divide by 1,000 for the unitless ratio |
| `Volt_THD` | `value` | Voltage THD ratio multiplied by 1,000 | Divide by 10 for percent; divide by 1,000 for ratio |
| `Curr_THD` | `value` | Current THD ratio multiplied by 1,000 | Divide by 10 for percent; divide by 1,000 for ratio |
| `Volt_Fund` | `value` | Millivolts (mV), fundamental voltage | Divide by 1,000 for V |
| `Curr_Fund` | `value` | Milliamperes (mA), fundamental current | Divide by 1,000 for A |
| `Power_Energy_Acc` | `value` | Watt-hours (Wh), accumulated active energy | No conversion for Wh; divide by 1,000 for kWh |
| `Reactive_Energy_Acc` | `value` | Volt-ampere reactive hours (varh), pending scaling verification | No conversion for varh; divide by 1,000 for kvarh, subject to scaling verification |
| `temperature` | `value` | Tenths of a degree Celsius | Divide by 10 for degrees Celsius |

Example conversions:

| Measurement and field | Stored value | Display value |
| --- | --- | --- |
| `Voltage.value` | `120000.0` | 120 V |
| `Current.value` | `1500.0` | 1.5 A |
| `Power_Factor.value` | `950.0` | 0.950 |
| `Volt_THD.value` | `35.0` | 3.5% |
| `temperature.value` | `253.0` | 25.3 degrees Celsius |

## Database: `SP_Features`, measurement: `Features_v2`

| InfluxDB field | Meaning | Stored unit | Conversion for display |
| --- | --- | --- | --- |
| `VF_Amplitude` | Voltage amplitude | Volts (V) | None for V |
| `IF_Amplitude` | Current amplitude | Amperes (A) | None for A |
| `VF_Frequency` | Voltage frequency | Hertz (Hz) | None |
| `IF_Frequency` | Current frequency | Hertz (Hz) | None |
| `VF_THD` | Voltage total harmonic distortion | Unitless ratio | Multiply by 100 for percent |
| `IF_THD` | Current total harmonic distortion | Unitless ratio | Multiply by 100 for percent |
| `VF_Phase` | Voltage phase angle | Radians (rad) | Multiply by 180/pi for degrees |
| `IF_Phase` | Current phase angle | Radians (rad) | Multiply by 180/pi for degrees |
| `VF_ROCOF` | Voltage rate of change of frequency | Hertz per second (Hz/s) | None |
| `IF_ROCOF` | Current rate of change of frequency | Hertz per second (Hz/s) | None |
| `VF_RMS` | Voltage RMS | Volts (V) | None for V |
| `IF_RMS` | Current RMS | Amperes (A) | None for A |
| `VF_Amplitude2` | Voltage second-harmonic amplitude | Volts (V) | None for V |
| `IF_Amplitude2` | Current second-harmonic amplitude | Amperes (A) | None for A |
| `VF_Frequency2` | Voltage second-harmonic frequency | Hertz (Hz) | None |
| `IF_Frequency2` | Current second-harmonic frequency | Hertz (Hz) | None |

Example conversions:

| Field | Stored value | Display value |
| --- | --- | --- |
| `VF_RMS` | `120.0` | 120 V |
| `IF_RMS` | `1.5` | 1.5 A |
| `VF_Frequency` | `60.0` | 60 Hz |
| `VF_THD` | `0.035` | 3.5% |
| `VF_Phase` | `1.5707963268` | Approximately 90 degrees |
