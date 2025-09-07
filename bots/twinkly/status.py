#!/usr/bin/env python

import xled
import json
import sys

def get_control():
    d = xled.discover.discover()
    return xled.control.HighControlInterface(d.ip_address, d.hw_address)


def get_status(ctrl):
    status = ctrl.get_mode().data
    status["brightness"] = ctrl.get_brightness().data['value']
    status["saturation"] = ctrl.get_saturation().data['value']
    return status


def main():
    ctrl = get_control()
    status = get_status(ctrl)
    sys.stdout.write(json.dumps(status))


if __name__ == "__main__":
    main()