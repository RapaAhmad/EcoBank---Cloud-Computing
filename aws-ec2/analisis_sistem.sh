#!/bin/bash

LOG_FILE="$HOME/hasil_analisis.log"
TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S %Z")

{
  echo "========================================"
  echo "LAPORAN ANALISIS EC2 LINUX - CLOUD GANG"
  echo "Waktu       : $TIMESTAMP"
  echo "Hostname    : $(hostname)"
  echo "OS / Kernel : $(uname -srm)"
  echo "Uptime      : $(uptime -p)"
  echo "CPU Core    : $(nproc)"
  echo "IP Lokal    : $(hostname -I)"
  echo "Penggunaan Disk (/):"
  df -h / | awk 'NR==1 || NR==2 {print "  " $0}'
  echo "Penggunaan Memori:"
  free -h | awk 'NR==1 || NR==2 {print "  " $0}'
  echo "========================================"
} | tee -a "$LOG_FILE"

echo "Log tersimpan di: $LOG_FILE"
