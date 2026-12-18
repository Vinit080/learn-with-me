# Ascend Canonical Workbook Import Contract (`schema_version = 1.0.0`)

Ascend imports a private `.xlsx` workbook locally in the browser (`max 10 MiB`). No workbook data is embedded in the production bundle by default.

## Sheet & Header Requirements

All 8 sheets must be present in lowercase, with headers on row 1 (exact case-sensitive names, no title row, no Excel formula cells):

1. `meta`: `key`, `value`
   - Required keys: `schema_version` (`1.0.0`), `plan_id`, `plan_title`, `start_date`, `end_date`, `target_ctc_lpa`, `target_roles`, `dsa_language`, `time_zone`, `days_count`, `dsa_target`, `sql_target`, `system_design_target`, `application_target`, `mock_target`, `project_milestone_target`, `import_mode`, `revision_offsets_days`.
2. `days`: `date`, `weekday`, `week_no`, `phase`, `planned_hours`, `dsa_target`, `sql_target`, `application_target`, `dsa_block`, `dsa_assignment`, `cs_sql_block`, `project_block`, `college_gym_rest`, `evening_action`, `day_type`
   - Unique ascending dates with zero calendar gaps from `meta.start_date` to `meta.end_date`.
   - `day_type`: `study` | `light_review`.
3. `nodes`: `node_id`, `parent_id`, `track`, `kind`, `title`, `lesson_outline`, `objective`, `resource_ids`, `sort_order`, `start_date`, `due_date`
   - `track`: `dsa` | `sql` | `cs` | `design` | `projects` | `career`.
   - `kind`: `track` | `module` | `project` | `milestone`.
   - `parent_id` blank for root nodes only; parent references exist and form a cycle-free tree/forest.
4. `edges`: `edge_id`, `from_node_id`, `to_node_id`, `relationship`
   - `relationship`: `recommended` | `requires`.
   - No self-loops, no duplicate directed pairs, and no dependency cycles (verified with Kahn's algorithm).
5. `tasks`: `task_id`, `node_id`, `task_type`, `scheduled_date`, `due_date`, `title`, `instructions`, `difficulty`, `estimated_minutes`, `practice_url`, `resource_ids`, `completion_criteria`, `workspace_type`, `notes`
   - `task_type`: `dsa_problem` | `sql_exercise` | `cs_lesson` | `system_design` | `project_milestone` | `mock_interview`.
   - `difficulty`: `easy` | `medium` | `hard` | `advanced`.
   - `workspace_type`: `code` | `sql` | `lesson` | `diagram` | `project` | `mock`.
   - Scheduled counts of `dsa_problem` and `sql_exercise` per date must match `days.dsa_target` and `days.sql_target`.
6. `resources`: `resource_id`, `title`, `url`, `type`
   - Unique `resource_id`; `url` must be `https://`.
7. `sql_schema`: `table_name`, `column_name`, `type`
8. `schema`: `sheet`, `field`, `type`, `required`, `validation_or_meaning`
