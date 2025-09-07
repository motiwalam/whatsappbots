#!/usr/bin/env python

import sys
import xled
import json

ALIASES_PATH = "./data/aliases.json"

def get_control():
    d = xled.discover.discover()
    return xled.control.HighControlInterface(d.ip_address, d.hw_address)

def hex_to_rgb(hs):
    return tuple(int(c, 16) for c in (hs[:2], hs[2:4], hs[4:6]))

def rgb_to_mode(r, g, b):
    return {
        'mode': 'color',
        'color_config': {
            'red': r,
            'green': g,
            'blue': b
        }
    }

def clamp(n, mn, mx):
    if n < mn:
        return mn
    elif n > mx:
        return mx
    return n


def get_dispatcher(effect):
    dispatch_rgb = lambda rgb: lambda c: c.set_mode_json(rgb_to_mode(*rgb))

    if effect.startswith('#'):
        return dispatch_rgb(hex_to_rgb(effect[1:]))
    
    elif effect.startswith("$"):
        rgb = tuple(map(int, effect[1:].split(',')))
        return dispatch_rgb(rgb)

    elif effect.startswith("B%"):
        b = clamp(int(effect[2:]), 0, 101)
        return lambda c: c.set_brightness(b)
    
    elif effect.startswith("S%"):
        s = clamp(int(effect[2:]), 0, 101)
        return lambda c: c.set_saturation(s)

    with open(ALIASES_PATH) as fh:
        ALIASES = json.loads(fh.read())

    if effect in ALIASES["colors"]:
        return dispatch_rgb(ALIASES["colors"][effect])

    else:
        # no op
        return lambda c: c


def main():
    ctrl = get_control()
    effect = sys.argv[1]

    ctrl.turn_on()
    get_dispatcher(effect)(ctrl)



if __name__ == "__main__":
    main()
