# HEARTBEAT.md

## Self-Improving Check
- Read `./skills/self-improving/heartbeat-rules.md`
- Use `~/self-improving/heartbeat-state.md` for last-run markers
- If no file inside `~/self-improving/` changed, return `HEARTBEAT_OK`

## Memory Hygiene Check
- Read `./skills/memory-hygiene/SKILL.md`
- Audit vector memory: check for bloated/junk entries
- If memory is bloated, trigger cleanup
- Use `~/self-improving/heartbeat-state.md` for last-run markers

## Proactivity Check
- Read `~/proactivity/heartbeat.md`
- Re-check active blockers and promised follow-ups
- Stay silent unless something changed or needs a decision
