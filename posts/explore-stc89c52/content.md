## Environment setup (Linux)

### Install the SDCC compiler

> **Reference:** SDCC (Small Device C Compiler) is a C compiler suite for C89, C99, C11, and C23. It mainly supports the 8051, Z80, STM8, 6502, and HC08 families.

#### 1. Build from source

Download the source code from the [official website](https://sdcc.sourceforge.net/index.php#Download).

After unpacking it, build SDCC with the options below. SDCC works on many platforms, but I only needed the 8051 family, so I disabled the others. If the build reports a missing dependency, install it and try again.

```bash
CC=clang CXX=clang++ \
./configure \
  --prefix=$HOME/opt/sdcc/ \
  --disable-z80-port \
  --disable-z180-port \
  --disable-r2k-port \
  --disable-r2ka-port \
  --disable-r3ka-port \
  --disable-sm83-port \
  --disable-tlcs90-port \
  --disable-ez80_z80-port \
  --disable-z80n-port \
  --disable-r800-port \
  --disable-ds390-port \
  --disable-ds400-port \
  --disable-pic14-port \
  --disable-pic16-port \
  --disable-hc08-port \
  --disable-s08-port \
  --disable-stm8-port \
  --disable-pdk13-port \
  --disable-pdk14-port \
  --disable-pdk15-port \
  --disable-mos6502-port \
  --disable-mos65c02-port \
  --disable-f8-port

make -j$(nproc)
make install
```

#### 2. Install with a package manager

```bash
# Example for Ubuntu
apt install sdcc
```

### Install the stcgal flashing tool

> **Reference:** stcgal is a command-line flashing tool for STC microcontrollers. It works with 8051-compatible chips. STC chips use a UART or USB bootloader (BSL), which sends firmware over a serial connection and writes it to program and IAP memory.

Install Python and pip first, then install stcgal:

```bash
pip install stcgal
```

### Connect to the board's serial port

> **Reference:** The CH341 is a multi-purpose USB chip that supports serial, parallel, I2C, and SPI interfaces. The common version for development boards provides a USB-to-TTL serial connection.

#### Check the CH341 driver

Run this command to see whether the CH341 driver is loaded:

```bash
lsmod | grep ch341
```

If you get no output, load the driver manually. Most Linux systems already include it:

```bash
modprobe usbserial
modprobe ch341
```

After you connect the board over USB, Linux should create a serial device, usually `/dev/ttyUSB0`. Use `dmesg -w` to see the exact name:

```text
[3169272.084366] ch341 3-9.2:1.0: ch341-uart converter detected
[3169272.085505] usb 3-9.2: ch341-uart converter now attached to ttyUSB0
```

#### Driver conflict

If the log contains text such as `brltty, disconnected`, the `brltty` driver may be taking over the CH341 device. Disable or remove `brltty` and try again:

```text
[3168735.065367] input: PC Speaker as /devices/platform/pcspkr/input/input43
[3168735.579503] input: BRLTTY 6.6 Linux Screen Driver Keyboard as /devices/virtual/input/input44
[3168735.676377] usb 3-9.2: usbfs: interface 0 claimed by ch341 while 'brltty' sets config #1
[3168735.677058] ch341-uart ttyUSB0: ch341-uart converter now disconnected from ttyUSB0
[3168735.677079] ch341 3-9.2:1.0: device disconnected
```

#### Allow access to the serial device

Flashing sends data to the serial device, so give your user write access to it:

```bash
chmod 666 /dev/ttyUSB0
```

### Test the setup

This program turns on four LEDs:

```c
/* main.c */

#include "8052.h"

void main(void)
{
    P2 = 0xf0; // Turn on four LEDs
    while (1)
        ;
}
```

Compile and flash it:

```bash
sdcc -o main.ihx main.c         # Compile C code into firmware
packihx main.ihx > main.hex     # Package the firmware as Intel HEX
stcgal -p /dev/ttyUSB0 main.hex # Flash the MCU
```

You should see the message below. Power-cycle the board and stcgal will start flashing:

```text
Waiting for MCU, please cycle power:
```

### References

- [SDCC - Small Device C Compiler](https://sdcc.sourceforge.net/)
- [stcgal - Open Source STC MCU ISP flash tool](https://github.com/grigorig/stcgal)

## LED module

![LED module](./images/led-module.png)

In this circuit, the LED anode is connected to VCC. When the negative side is pulled low, current can flow and the LED turns on. From the software side, that means writing `0` to the matching pin. A resistor between the LED and VCC limits the current and protects the LED.

For example, D1 is connected to P20. Writing `0` to P20 turns D1 on. This example turns on D1 through D4:

```c
#include "8052.h"

void main(void)
{
               /* P27 P26 P25 P24 P23 P22 P21 P20 */
               /* D8  D7  D6  D5  D4  D3  D2  D1  */
    P2 = 0xf0; /* 1   1   1   1   0   0   0   0   */
    while (1)
        ;
}
```

## Push buttons

![Push buttons](./images/independent-buttons.png)

When the MCU starts, its pins are high, which means `1`. A released push button also leaves its pin high. Pressing the button pulls the pin low (`0`), and releasing it brings the pin back to `1`. The program can therefore check the pin value to tell whether the button is pressed.

Push buttons are mechanical, so the contact can bounce when it is pressed or released. That creates a short burst of unstable readings. One press cycle looks like this:

![Button bounce](./images/button-bounce.png)

1. The button starts in the released state (stable).
2. The button is pressed, and the contact bounces between pressed and released (unstable).
3. After a moment, the pressed state becomes stable.
4. The button is released, and the contact bounces again (unstable).
5. After a moment, the released state becomes stable.

The button should only change state twice in this cycle (`1 -> 0 -> 1`), but bouncing can make it change many more times. Consider this code:

```c
while (1) {
    if (P32 == 0)
        P20 = 1;
    else
        P20 = 0;
}
```

When K3 is pressed, D1 turns on. When K3 is released, D1 turns off. A quick press should make D1 flash once, but bouncing can make it flash several times. The flashes may be too fast for your eye to notice.

The fix is to wait briefly after a state change so the contact can settle:

```c
while (1) {
    if (P32 == 0) {         /* Button is pressed */
        delay();            /* Wait for the 1-to-0 bounce to settle */
        while (P32 == 0)    /* Wait until the button is released */
            ;
        delay();            /* Wait for the 0-to-1 bounce to settle */
        /* The press cycle is complete. Run the button action here. */
        P20 = 1;
    } else
        P20 = 0;
}
```
