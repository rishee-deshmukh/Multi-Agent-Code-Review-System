import subprocess
import sys


def export_usage(customer, month):
    command = f"usage-report --customer '{customer}' --month {month} > /srv/reports/usage.csv"
    subprocess.run(command, shell=True, check=True)  # @label command_injection critical


if __name__ == "__main__":
    export_usage(sys.argv[1], sys.argv[2])
