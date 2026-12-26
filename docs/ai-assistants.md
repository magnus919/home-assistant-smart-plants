# Use an AI assistant

An AI assistant such as Claude or ChatGPT can write plant notifications for you. Tell it what
you want and give it this page, so it uses the Smart Plants triggers. For a daily report or a
message when a plant needs water, you can also use [Notifications](notifications.md) in the
panel, without an assistant.

## Ask for an automation

Copy this and change the first sentence:

```text
Send me a Telegram message when one of my plants needs water.

Write a Home Assistant automation for this. First read
https://github.com/mikekuss/home-assistant-smart-plants/blob/main/docs/ai-assistants.md
Ask me for entity IDs you don't know. Show me the YAML before you save anything.
```

Then add the automation:

1. Go to **Settings > Automations & scenes** and create a new, empty automation.
2. Select **⋮ > Edit in YAML** and paste the text.
3. Check the plants and where the message goes, then select **Save**.

Home Assistant's own [MCP server](https://www.home-assistant.io/integrations/mcp_server/) has no
tool to save automations (as of Home Assistant 2026.12), so you paste the text yourself. An
assistant that has other access to your Home Assistant may save it for you.

## Rules for the assistant

- Use the triggers that start with `smart_plants.`, not state triggers on the plant entities.
  They skip snoozed plants and don't fire after a restart. All triggers, conditions and options
  are in [Automations](automations.md).
- Of the conditions, only `smart_plants.needs_attention` skips snoozed plants, so use it for
  several plants. With the others, target one plant and add `smart_plants.is_not_snoozed` for it.
- Care task types are `fertilize`, `prune`, `repot`, `pests`, `winter_protection` and `custom`.
- For all plants, target the **All plants** entity, `binary_sensor.smart_plants_all_plants`.
- Send to a notify entity with `notify.send_message`, or to a phone with its own action, such
  as `notify.mobile_app_my_phone`.
- Keep the trigger IDs `smart_plants_needs_water` and `smart_plants_daily_report` of the first
  two examples only when the target is **All plants**, otherwise leave the ID out. The panel
  lists automations with these IDs under
  [Your notifications](notifications.md#your-notifications) as *For all plants*.
- A time condition for quiet hours drops the message instead of sending it later. Tell the
  user, and offer the daily report as well.
- Don't switch pumps or valves unless the user asks for it. Then follow
  [Water automatically, safely](automations.md#water-automatically-safely).

## Examples

Replace the entity IDs with your own. The Telegram integration adds a notify entity for each
chat. If the name of a plant, area or task contains `_`, `*`, `[` or a backtick, set the parse
mode to plain text in the options of the Telegram integration.

### Telegram message when a plant needs water

Each plant sends its own message once it has needed water for 30 minutes.

```yaml
alias: "Plants: needs water"
triggers:
  - trigger: smart_plants.needs_water
    id: smart_plants_needs_water
    target:
      entity_id: binary_sensor.smart_plants_all_plants
    options:
      for:
        minutes: 30
actions:
  - action: notify.send_message
    target:
      entity_id: notify.telegram_bot_chat
    data:
      title: "{{ trigger.plant }} needs water"
      message: "Water it when you get a chance."
mode: queued
max: 20
```

### Daily report at 7:00, only when there is something to do

The report covers plants that need water, have a problem or have a care task due. To get care
tasks only, set `include` to `[care_tasks]`, in the condition under `options` and in the report
action under `data`.

```yaml
alias: "Plants: daily report"
triggers:
  - trigger: time
    at: "07:00:00"
    id: smart_plants_daily_report
conditions:
  - condition: smart_plants.needs_attention
    target:
      entity_id: binary_sensor.smart_plants_all_plants
actions:
  - action: smart_plants.get_report
    target:
      entity_id: binary_sensor.smart_plants_all_plants
    response_variable: report
  - action: notify.send_message
    target:
      entity_id: notify.telegram_bot_chat
    data:
      title: "{{ report.title }}"
      message: "{{ report.message }}"
mode: single
```

### Message when one plant's fertilizing is due

This needs a *Fertilize* [care task](care.md#add-a-care-task) on the plant. Target the task's
entity. The message comes once, when the task becomes due. A task that is already due doesn't
send one.

```yaml
alias: "Monstera: fertilizing due"
triggers:
  - trigger: smart_plants.care_task_due
    target:
      entity_id: binary_sensor.monstera_fertilize
actions:
  - action: notify.mobile_app_my_phone
    data:
      title: "{{ trigger.plant }}"
      message: "Due: {{ trigger.task }}"
mode: queued
```
