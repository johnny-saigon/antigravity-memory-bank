#!/usr/bin/env bash
# Antigravity Memory Bank — invideo Multitrack Timeline Assembly Helper
# Implements /hyperframes-to-invideo + /invideo-generate (Seedance 2.5 Digital Twin + ElevenLabs TTS/Music/SFX)

set -euo pipefail

echo "🎬 Antigravity Memory Bank — invideo Multitrack Assembly"
echo "1. Verify invideo CLI authentication:"
if ! command -v invideo >/dev/null 2>&1; then
  echo "ℹ️  invideo CLI not installed globally. Install with: npm install -g invideo (or brew install invideoio/tap/invideo)"
  echo "   Fallback: npx -y invideo@latest auth status"
  exit 0
fi

invideo auth status

cat <<'EOF'

Next Steps (Interactive invideo Timeline Workflow):
1. Record or export your 6-Act screen choreography from docs/video/memory-bank-showcase-studio.html (.webm / .mp4).
2. Upload your screen recording & self-recorded Digital Twin video to invideo:
   invideo media upload ./antigravity-memory-bank-demo.webm
   invideo media upload ./my-digital-twin.mp4
3. (Optional) Generate a lip-synced Digital Twin intro with Seedance 2.5 (.r2v) — price first with --dry-run:
   invideo gen models --query "seedance"
   invideo gen run seedance_2_5.r2v --dry-run --prompt "Presenter @Image1 speaks to camera: \"One command gives Antigravity permanent memory.\" Natural desk lighting. Preserve: presenter identity, background, and framing."
4. Generate ElevenLabs voice-over, tactile UI SFX (elevenlabs_sfx), and ducked instrumental music:
   invideo gen models --query "elevenlabs"
5. Lay out Track V1 (Screen Choreography), Track V2 (Digital Twin Hero/PiP), Track V3 (2-3 word callouts), and Audio Buses, then export for Substack & YouTube!
EOF
