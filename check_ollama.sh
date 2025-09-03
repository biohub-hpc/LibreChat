#!/bin/bash

set -x

kill_11434_processes() {
    # Find all PIDs associated with the name "11434"
    local pid=$(pgrep -f "11434" | cut -d' ' -f2)

    # Check if any PID was found
    if [ -z "$pid" ]; then
        echo "No process named 11434 or with PIDs containing 11434 is running."
        return
    fi

    # Kill the identified processes
    kill $pid

    # Verify that all relevant processes have been killed
    if [ -z "$(pgrep -f "$pid")" ]; then
        echo "All processes associated with PIDs containing 11434 have been successfully terminated."
    else
        echo "Some processes associated with PIDs containing 11434 were not killed. Check again for other PIDs or process names."
    fi
}
set -x
curl --fail http://sam.clusternet:11434 > /dev/null 2>&1
if [ $? -eq 0 ]; then
   echo "OLLAMA is already running on port 11434."
   exit 0
fi

kill_11434_processes

# Variables
USERNAME=$USER
REMOTE_HOST="login-02"
LC_PORT=11434
SBATCH_FILE="start_ollama.sb" # Path to your SLURM batch script on local machine
BATCH_SCRIPT_CONTENT="#!/bin/bash
#SBATCH --gres=gpu:1
#SBATCH --partition=gpu
#SBATCH -t 4:00:00

# Load necessary module/environment if needed
module load ollama/0.6.8

export OLLAMA_HOST="0.0.0.0:11434"
#export OLLAMA_MODELS=$HOME/ollama_models
ollama serve

echo \"\$(hostname) - Running custom job\"\n\n
"
LOCAL_PORT=$LC_PORT# The local port to bind the SSH tunnel to

# Create SLURM batch script file
mkdir -p "$(dirname "$SBATCH_FILE")" && echo "$BATCH_SCRIPT_CONTENT" > "$SBATCH_FILE"

scp $SBATCH_FILE $REMOTE_HOST:
echo "Submitting SLURM job script..."

# Submit the SLURM job using sacct from a remote host
line=$(ssh $USERNAME@$REMOTE_HOST "sbatch $SBATCH_FILE")
JOB_ID=`echo $line | awk -F " " '{print $4}'`
echo $JOB_ID
if [ -z "$JOB_ID" ]; then
    echo "Failed to submit SLURM job."
    exit 1
fi

echo "Job submitted successfully. Job ID: $JOB_ID"

iter=0
# Wait until job is running
while true; do
  sleep 5
  status=`ssh $REMOTE_HOST squeue -j $JOB_ID | tail -n 1 | awk -F " " '{print $5}'`
  # If the job is running, exit the loop
  if [ "$status" = 'R' ]; then
      echo "Job has started running"
      break
  fi
  iter=$iter+1
  if [ "$iter" -gt 100 ]; then
      break
  fi
done

echo "Fetching allocated node hostname..."
ssh $USERNAME@$REMOTE_HOST "squeue -j $JOB_ID --noheader -o %R 1> gpunode && scp gpunode sam:"
ALLOCATED_NODE=`cat ~/gpunode`

if [ -z "$ALLOCATED_NODE" ]; then
    echo "Failed to retrieve the job node after allocation."
    exit 1
fi

echo "Allocated Node: $ALLOCATED_NODE"

# Set up an SSH tunnel from local host to allocated GPU node
ssh -Nfq -L sam.clusternet:${LC_PORT}:${ALLOCATED_NODE}:${LC_PORT} login-02

if [ $? -eq 0 ]; then
    echo "SSH tunnel established successfully!"
    echo "Access your remote service at localhost:${LC_PORT}."
else
    echo "Failed to establish SSH tunnel."
fi
