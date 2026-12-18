import {
  addDaysToIsoDate,
  compareIsoDates,
  normalizeCellDate,
} from '@/domain/date';
import {
  containsMaliciousPattern,
  dayTypeSchema,
  difficultySchema,
  edgeRelationshipSchema,
  EXPECTED_HEADERS,
  isSafeHttpsUrl,
  nodeKindSchema,
  parseCsvIds,
  parseRevisionOffsets,
  parseStrictInteger,
  parseStrictNumber,
  REQUIRED_META_KEYS,
  REQUIRED_SHEETS,
  SUPPORTED_SCHEMA_VERSION,
  taskTypeSchema,
  trackSchema,
  workspaceTypeSchema,
} from '@/domain/schemas/workbook';
import type {
  ImportIssue,
  ImportPreviewResult,
  ParsedWorkbook,
  PlanDay,
  PlanEdge,
  PlanMeta,
  PlanNode,
  PlanResource,
  PlanTask,
  SchemaDocRow,
  SqlSchemaColumn,
} from '@/domain/types/plan';

export interface RawSheetData {
  headers: string[];
  rows: Array<{
    rowNumber: number; // 1-based Excel row (header is row 1, data starts row 2)
    cells: Record<string, unknown>;
    formulaColumns: string[];
  }>;
}

export type RawWorkbookSheets = Record<string, RawSheetData | undefined>;

function asTrimmedString(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function addIssue(
  issues: ImportIssue[],
  sheet: string,
  row: number,
  column: string,
  value: unknown,
  message: string,
  suggestion: string,
  severity: 'error' | 'warning' = 'error',
): void {
  issues.push({
    severity,
    sheet,
    row,
    column,
    value: value === null || value === undefined ? '' : String(value).slice(0, 120),
    message,
    suggestion,
  });
}

function checkMaliciousRow(
  issues: ImportIssue[],
  sheet: string,
  rowNumber: number,
  cells: Record<string, unknown>,
): void {
  for (const [col, val] of Object.entries(cells)) {
    if (typeof val === 'string' && containsMaliciousPattern(val)) {
      addIssue(
        issues,
        sheet,
        rowNumber,
        col,
        val,
        'Disallowed HTML/script or unsafe URI pattern detected in cell text.',
        'Remove HTML tags, inline event handlers, or script URIs; keep plain text or HTTPS links.',
      );
    }
  }
}

export async function computeFingerprint(input: unknown): Promise<string> {
  const json = JSON.stringify(input);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(json);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic FNV-1a fallback for environments without SubtleCrypto
  let hash = 2166136261;
  for (let i = 0; i < json.length; i += 1) {
    hash ^= json.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export async function validateRawWorkbook(
  rawSheets: RawWorkbookSheets,
): Promise<ImportPreviewResult> {
  const issues: ImportIssue[] = [];

  // 1. Validate required sheets and exact case-sensitive headers
  for (const sheetName of REQUIRED_SHEETS) {
    const sheet = rawSheets[sheetName];
    if (!sheet) {
      addIssue(
        issues,
        sheetName,
        1,
        '(sheet)',
        '',
        `Missing required sheet "${sheetName}".`,
        `Add a lowercase tab named "${sheetName}" with header columns: ${EXPECTED_HEADERS[sheetName].join(', ')}.`,
      );
      continue;
    }

    const expected = EXPECTED_HEADERS[sheetName];
    for (const col of expected) {
      if (!sheet.headers.includes(col)) {
        addIssue(
          issues,
          sheetName,
          1,
          col,
          sheet.headers.join(', '),
          `Missing required column "${col}" in sheet "${sheetName}".`,
          `Ensure row 1 of "${sheetName}" has exact lowercase header "${col}".`,
        );
      }
    }

    // Reject formula cells in import data
    for (const row of sheet.rows) {
      for (const fCol of row.formulaColumns) {
        addIssue(
          issues,
          sheetName,
          row.rowNumber,
          fCol,
          row.cells[fCol],
          'Formula cells are not allowed in canonical import data.',
          'Replace Excel formulas with evaluated literal values before importing.',
        );
      }
      checkMaliciousRow(issues, sheetName, row.rowNumber, row.cells);
    }
  }

  // Stop early if structural sheets/headers are missing
  if (issues.some((i) => i.row === 1 && (i.column === '(sheet)' || EXPECTED_HEADERS[i.sheet as (typeof REQUIRED_SHEETS)[number]]?.includes(i.column)))) {
    return buildEmptyPreview(issues);
  }

  // 2. Parse `meta`
  const metaSheet = rawSheets.meta!;
  const metaMap = new Map<string, { value: unknown; rowNumber: number }>();
  for (const row of metaSheet.rows) {
    const key = asTrimmedString(row.cells.key);
    if (!key) {
      addIssue(
        issues,
        'meta',
        row.rowNumber,
        'key',
        row.cells.key,
        'Meta key cannot be blank.',
        'Remove empty rows or supply a valid meta key.',
      );
      continue;
    }
    if (metaMap.has(key)) {
      addIssue(
        issues,
        'meta',
        row.rowNumber,
        'key',
        key,
        `Duplicate meta key "${key}".`,
        'Keep only one row per meta key.',
      );
      continue;
    }
    metaMap.set(key, { value: row.cells.value, rowNumber: row.rowNumber });
  }

  for (const reqKey of REQUIRED_META_KEYS) {
    if (!metaMap.has(reqKey)) {
      addIssue(
        issues,
        'meta',
        1,
        'key',
        reqKey,
        `Missing required meta key "${reqKey}".`,
        `Add a row in meta with key "${reqKey}".`,
      );
    }
  }

  const getMetaEntry = (key: string) => metaMap.get(key);
  const schemaVersion = asTrimmedString(getMetaEntry('schema_version')?.value);
  if (schemaVersion && schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    addIssue(
      issues,
      'meta',
      getMetaEntry('schema_version')?.rowNumber ?? 2,
      'value',
      schemaVersion,
      `Unsupported schema_version "${schemaVersion}". Expected "${SUPPORTED_SCHEMA_VERSION}".`,
      `Use a workbook matching schema_version ${SUPPORTED_SCHEMA_VERSION}.`,
    );
  }

  const planId = asTrimmedString(getMetaEntry('plan_id')?.value);
  const planTitle = asTrimmedString(getMetaEntry('plan_title')?.value);
  if (metaMap.has('plan_id') && !planId) {
    addIssue(
      issues,
      'meta',
      getMetaEntry('plan_id')!.rowNumber,
      'value',
      '',
      'plan_id must not be empty.',
      'Provide a stable non-empty plan_id (e.g. ascend_be_it_2027).',
    );
  }
  if (metaMap.has('plan_title') && !planTitle) {
    addIssue(
      issues,
      'meta',
      getMetaEntry('plan_title')!.rowNumber,
      'value',
      '',
      'plan_title must not be empty.',
      'Provide a descriptive plan_title.',
    );
  }

  const metaStartDate = normalizeCellDate(getMetaEntry('start_date')?.value);
  const metaEndDate = normalizeCellDate(getMetaEntry('end_date')?.value);
  if (metaMap.has('start_date') && !metaStartDate) {
    addIssue(
      issues,
      'meta',
      getMetaEntry('start_date')!.rowNumber,
      'value',
      getMetaEntry('start_date')!.value,
      'Invalid start_date; expected YYYY-MM-DD or valid Excel serial date.',
      'Format start_date as YYYY-MM-DD.',
    );
  }
  if (metaMap.has('end_date') && !metaEndDate) {
    addIssue(
      issues,
      'meta',
      getMetaEntry('end_date')!.rowNumber,
      'value',
      getMetaEntry('end_date')!.value,
      'Invalid end_date; expected YYYY-MM-DD or valid Excel serial date.',
      'Format end_date as YYYY-MM-DD.',
    );
  }
  if (metaStartDate && metaEndDate && compareIsoDates(metaEndDate, metaStartDate) < 0) {
    addIssue(
      issues,
      'meta',
      getMetaEntry('end_date')!.rowNumber,
      'value',
      metaEndDate,
      `end_date (${metaEndDate}) is before start_date (${metaStartDate}).`,
      'Ensure end_date is on or after start_date.',
    );
  }

  const parseMetaInt = (key: string, min = 0): number => {
    const entry = getMetaEntry(key);
    if (!entry) return 0;
    const parsed = parseStrictInteger(entry.value);
    if (parsed === null || parsed < min) {
      addIssue(
        issues,
        'meta',
        entry.rowNumber,
        'value',
        entry.value,
        `Invalid integer for "${key}" (must be >= ${min}).`,
        `Set "${key}" to a whole number >= ${min}.`,
      );
      return 0;
    }
    return parsed;
  };

  const targetCtcEntry = getMetaEntry('target_ctc_lpa');
  const targetCtc = targetCtcEntry ? parseStrictNumber(targetCtcEntry.value) : null;
  if (targetCtcEntry && (targetCtc === null || targetCtc < 0)) {
    addIssue(
      issues,
      'meta',
      targetCtcEntry.rowNumber,
      'value',
      targetCtcEntry.value,
      'Invalid decimal for "target_ctc_lpa".',
      'Set target_ctc_lpa to a non-negative number (e.g. 12).',
    );
  }

  const daysCount = parseMetaInt('days_count', 1);
  const dsaTarget = parseMetaInt('dsa_target', 0);
  const sqlTarget = parseMetaInt('sql_target', 0);
  const systemDesignTarget = parseMetaInt('system_design_target', 0);
  const applicationTarget = parseMetaInt('application_target', 0);
  const mockTarget = parseMetaInt('mock_target', 0);
  const projectMilestoneTarget = parseMetaInt('project_milestone_target', 0);

  const revisionOffsetsEntry = getMetaEntry('revision_offsets_days');
  const revisionOffsets = revisionOffsetsEntry
    ? parseRevisionOffsets(revisionOffsetsEntry.value)
    : null;
  if (revisionOffsetsEntry && !revisionOffsets) {
    addIssue(
      issues,
      'meta',
      revisionOffsetsEntry.rowNumber,
      'value',
      revisionOffsetsEntry.value,
      'Invalid revision_offsets_days.',
      'Provide comma-separated non-negative integers like "1,7,21".',
    );
  }

  const meta: PlanMeta = {
    schema_version: schemaVersion || SUPPORTED_SCHEMA_VERSION,
    plan_id: planId,
    plan_title: planTitle,
    start_date: metaStartDate ?? '',
    end_date: metaEndDate ?? '',
    target_ctc_lpa: targetCtc ?? 0,
    target_roles: asTrimmedString(getMetaEntry('target_roles')?.value),
    dsa_language: asTrimmedString(getMetaEntry('dsa_language')?.value),
    time_zone: asTrimmedString(getMetaEntry('time_zone')?.value) || 'Asia/Kolkata',
    days_count: daysCount,
    dsa_target: dsaTarget,
    sql_target: sqlTarget,
    system_design_target: systemDesignTarget,
    application_target: applicationTarget,
    mock_target: mockTarget,
    project_milestone_target: projectMilestoneTarget,
    import_mode: asTrimmedString(getMetaEntry('import_mode')?.value),
    revision_offsets_days: revisionOffsets ?? [1, 7, 21],
  };

  // 3. Parse `resources`
  const resources: PlanResource[] = [];
  const resourceIdSet = new Set<string>();
  for (const row of rawSheets.resources!.rows) {
    const resourceId = asTrimmedString(row.cells.resource_id);
    const title = asTrimmedString(row.cells.title);
    const url = asTrimmedString(row.cells.url);
    const type = asTrimmedString(row.cells.type);

    if (!resourceId) {
      addIssue(
        issues,
        'resources',
        row.rowNumber,
        'resource_id',
        row.cells.resource_id,
        'resource_id cannot be blank.',
        'Provide a unique resource_id.',
      );
      continue;
    }
    if (resourceIdSet.has(resourceId)) {
      addIssue(
        issues,
        'resources',
        row.rowNumber,
        'resource_id',
        resourceId,
        `Duplicate resource_id "${resourceId}".`,
        'Ensure every resource_id is unique.',
      );
      continue;
    }
    if (!title) {
      addIssue(
        issues,
        'resources',
        row.rowNumber,
        'title',
        row.cells.title,
        'Resource title cannot be blank.',
        'Provide a descriptive resource title.',
      );
    }
    if (!isSafeHttpsUrl(url)) {
      addIssue(
        issues,
        'resources',
        row.rowNumber,
        'url',
        url,
        'Resource URL must use HTTPS.',
        'Use a valid https:// URL.',
      );
    }
    resourceIdSet.add(resourceId);
    resources.push({
      plan_id: planId,
      resource_id: resourceId,
      title,
      url,
      type,
    });
  }

  // 4. Parse `days`
  const days: PlanDay[] = [];
  const dayDateSet = new Set<string>();
  const dayMap = new Map<string, PlanDay>();
  let prevDate: string | null = null;

  for (const row of rawSheets.days!.rows) {
    const isoDate = normalizeCellDate(row.cells.date);
    if (!isoDate) {
      addIssue(
        issues,
        'days',
        row.rowNumber,
        'date',
        row.cells.date,
        'Invalid date in days sheet.',
        'Provide a valid YYYY-MM-DD civil date or Excel serial date.',
      );
      continue;
    }
    if (dayDateSet.has(isoDate)) {
      addIssue(
        issues,
        'days',
        row.rowNumber,
        'date',
        isoDate,
        `Duplicate date "${isoDate}" in days sheet.`,
        'Remove duplicate day rows so each date appears once.',
      );
      continue;
    }
    if (prevDate !== null) {
      if (compareIsoDates(isoDate, prevDate) <= 0) {
        addIssue(
          issues,
          'days',
          row.rowNumber,
          'date',
          isoDate,
          `Date "${isoDate}" is not strictly ascending after "${prevDate}".`,
          'Sort days in strictly ascending calendar order.',
        );
      } else {
        const expectedNext = addDaysToIsoDate(prevDate, 1);
        if (isoDate !== expectedNext) {
          addIssue(
            issues,
            'days',
            row.rowNumber,
            'date',
            isoDate,
            `Calendar gap between "${prevDate}" and "${isoDate}" (expected "${expectedNext}").`,
            'Include every calendar day consecutively with no gaps.',
          );
        }
      }
    }
    prevDate = isoDate;
    dayDateSet.add(isoDate);

    const weekNo = parseStrictInteger(row.cells.week_no);
    if (weekNo === null || weekNo < 1) {
      addIssue(
        issues,
        'days',
        row.rowNumber,
        'week_no',
        row.cells.week_no,
        'Invalid week_no (expected integer >= 1).',
        'Set week_no to a positive integer.',
      );
    }

    const plannedHours = parseStrictNumber(row.cells.planned_hours);
    if (plannedHours === null || plannedHours < 0) {
      addIssue(
        issues,
        'days',
        row.rowNumber,
        'planned_hours',
        row.cells.planned_hours,
        'Invalid planned_hours (must be >= 0).',
        'Set planned_hours to a non-negative number.',
      );
    }

    const dayDsaTarget = parseStrictInteger(row.cells.dsa_target);
    if (dayDsaTarget === null || dayDsaTarget < 0) {
      addIssue(
        issues,
        'days',
        row.rowNumber,
        'dsa_target',
        row.cells.dsa_target,
        'Invalid dsa_target (must be integer >= 0).',
        'Set dsa_target to a non-negative integer.',
      );
    }

    const daySqlTarget = parseStrictInteger(row.cells.sql_target);
    if (daySqlTarget === null || daySqlTarget < 0) {
      addIssue(
        issues,
        'days',
        row.rowNumber,
        'sql_target',
        row.cells.sql_target,
        'Invalid sql_target (must be integer >= 0).',
        'Set sql_target to a non-negative integer.',
      );
    }

    const dayAppTarget = parseStrictInteger(row.cells.application_target);
    if (dayAppTarget === null || dayAppTarget < 0) {
      addIssue(
        issues,
        'days',
        row.rowNumber,
        'application_target',
        row.cells.application_target,
        'Invalid application_target (must be integer >= 0).',
        'Set application_target to a non-negative integer.',
      );
    }

    const dayTypeRaw = asTrimmedString(row.cells.day_type);
    const dayTypeParsed = dayTypeSchema.safeParse(dayTypeRaw);
    if (!dayTypeParsed.success) {
      addIssue(
        issues,
        'days',
        row.rowNumber,
        'day_type',
        dayTypeRaw,
        `Invalid day_type "${dayTypeRaw}". Expected "study" or "light_review".`,
        'Set day_type to "study" or "light_review".',
      );
    }

    const dayObj: PlanDay = {
      plan_id: planId,
      date: isoDate,
      weekday: asTrimmedString(row.cells.weekday),
      week_no: weekNo ?? 1,
      phase: asTrimmedString(row.cells.phase),
      planned_hours: plannedHours ?? 0,
      dsa_target: dayDsaTarget ?? 0,
      sql_target: daySqlTarget ?? 0,
      application_target: dayAppTarget ?? 0,
      dsa_block: asTrimmedString(row.cells.dsa_block),
      dsa_assignment: asTrimmedString(row.cells.dsa_assignment),
      cs_sql_block: asTrimmedString(row.cells.cs_sql_block),
      project_block: asTrimmedString(row.cells.project_block),
      college_gym_rest: asTrimmedString(row.cells.college_gym_rest),
      evening_action: asTrimmedString(row.cells.evening_action),
      day_type: dayTypeParsed.success ? dayTypeParsed.data : 'study',
    };
    days.push(dayObj);
    dayMap.set(isoDate, dayObj);
  }

  if (metaStartDate && days.length > 0 && days[0]!.date !== metaStartDate) {
    addIssue(
      issues,
      'days',
      2,
      'date',
      days[0]!.date,
      `First day (${days[0]!.date}) does not match meta.start_date (${metaStartDate}).`,
      `Ensure days starts on ${metaStartDate}.`,
    );
  }
  if (metaEndDate && days.length > 0 && days[days.length - 1]!.date !== metaEndDate) {
    addIssue(
      issues,
      'days',
      days.length + 1,
      'date',
      days[days.length - 1]!.date,
      `Last day (${days[days.length - 1]!.date}) does not match meta.end_date (${metaEndDate}).`,
      `Ensure days ends on ${metaEndDate}.`,
    );
  }
  if (daysCount > 0 && days.length !== daysCount) {
    addIssue(
      issues,
      'meta',
      getMetaEntry('days_count')?.rowNumber ?? 2,
      'value',
      daysCount,
      `meta.days_count (${daysCount}) does not match actual days rows (${days.length}).`,
      `Update days_count to ${days.length} or fix missing/extra day rows.`,
    );
  }

  // 5. Parse `nodes`
  const nodes: PlanNode[] = [];
  const nodeMap = new Map<string, PlanNode>();
  const nodeRowMap = new Map<string, number>();

  for (const row of rawSheets.nodes!.rows) {
    const nodeId = asTrimmedString(row.cells.node_id);
    if (!nodeId) {
      addIssue(
        issues,
        'nodes',
        row.rowNumber,
        'node_id',
        row.cells.node_id,
        'node_id cannot be blank.',
        'Provide a unique node_id.',
      );
      continue;
    }
    if (nodeMap.has(nodeId)) {
      addIssue(
        issues,
        'nodes',
        row.rowNumber,
        'node_id',
        nodeId,
        `Duplicate node_id "${nodeId}".`,
        'Ensure every node_id is unique.',
      );
      continue;
    }

    const parentRaw = asTrimmedString(row.cells.parent_id);
    const parentId = parentRaw === '' ? null : parentRaw;

    const trackRaw = asTrimmedString(row.cells.track);
    const trackParsed = trackSchema.safeParse(trackRaw);
    if (!trackParsed.success) {
      addIssue(
        issues,
        'nodes',
        row.rowNumber,
        'track',
        trackRaw,
        `Invalid track "${trackRaw}".`,
        'Use one of: dsa, sql, cs, design, projects, career.',
      );
    }

    const kindRaw = asTrimmedString(row.cells.kind);
    const kindParsed = nodeKindSchema.safeParse(kindRaw);
    if (!kindParsed.success) {
      addIssue(
        issues,
        'nodes',
        row.rowNumber,
        'kind',
        kindRaw,
        `Invalid kind "${kindRaw}".`,
        'Use one of: track, module, project, milestone.',
      );
    }

    const sortOrder = parseStrictInteger(row.cells.sort_order);
    if (sortOrder === null) {
      addIssue(
        issues,
        'nodes',
        row.rowNumber,
        'sort_order',
        row.cells.sort_order,
        'Invalid integer sort_order.',
        'Provide an integer sort_order.',
      );
    }

    const startDate = normalizeCellDate(row.cells.start_date);
    const dueDate = normalizeCellDate(row.cells.due_date);
    if (!startDate) {
      addIssue(
        issues,
        'nodes',
        row.rowNumber,
        'start_date',
        row.cells.start_date,
        'Invalid node start_date.',
        'Format start_date as YYYY-MM-DD.',
      );
    } else if (
      metaStartDate &&
      metaEndDate &&
      (compareIsoDates(startDate, metaStartDate) < 0 || compareIsoDates(startDate, metaEndDate) > 0)
    ) {
      addIssue(
        issues,
        'nodes',
        row.rowNumber,
        'start_date',
        startDate,
        `Node start_date (${startDate}) is outside plan range [${metaStartDate}, ${metaEndDate}].`,
        'Set node start_date within the plan window.',
      );
    }

    if (!dueDate) {
      addIssue(
        issues,
        'nodes',
        row.rowNumber,
        'due_date',
        row.cells.due_date,
        'Invalid node due_date.',
        'Format due_date as YYYY-MM-DD.',
      );
    } else if (
      metaStartDate &&
      metaEndDate &&
      (compareIsoDates(dueDate, metaStartDate) < 0 || compareIsoDates(dueDate, metaEndDate) > 0)
    ) {
      addIssue(
        issues,
        'nodes',
        row.rowNumber,
        'due_date',
        dueDate,
        `Node due_date (${dueDate}) is outside plan range [${metaStartDate}, ${metaEndDate}].`,
        'Set node due_date within the plan window.',
      );
    }

    if (startDate && dueDate && compareIsoDates(dueDate, startDate) < 0) {
      addIssue(
        issues,
        'nodes',
        row.rowNumber,
        'due_date',
        dueDate,
        `Node due_date (${dueDate}) is before start_date (${startDate}).`,
        'Ensure node due_date >= start_date.',
      );
    }

    const resIds = parseCsvIds(row.cells.resource_ids);
    for (const rid of resIds) {
      if (!resourceIdSet.has(rid)) {
        addIssue(
          issues,
          'nodes',
          row.rowNumber,
          'resource_ids',
          rid,
          `Unknown resource_id "${rid}" referenced by node "${nodeId}".`,
          'Add this resource_id to the resources sheet or fix the reference.',
        );
      }
    }

    const nodeObj: PlanNode = {
      plan_id: planId,
      node_id: nodeId,
      parent_id: parentId,
      track: trackParsed.success ? trackParsed.data : 'dsa',
      kind: kindParsed.success ? kindParsed.data : 'module',
      title: asTrimmedString(row.cells.title),
      lesson_outline: asTrimmedString(row.cells.lesson_outline),
      objective: asTrimmedString(row.cells.objective),
      resource_ids: resIds,
      sort_order: sortOrder ?? 0,
      start_date: startDate ?? '',
      due_date: dueDate ?? '',
    };

    nodes.push(nodeObj);
    nodeMap.set(nodeId, nodeObj);
    nodeRowMap.set(nodeId, row.rowNumber);
  }

  // Validate parent references and parent cycles
  for (const node of nodes) {
    const rowNum = nodeRowMap.get(node.node_id) ?? 2;
    if (node.parent_id !== null) {
      if (node.parent_id === node.node_id) {
        addIssue(
          issues,
          'nodes',
          rowNum,
          'parent_id',
          node.parent_id,
          `Node "${node.node_id}" cannot be its own parent.`,
          'Leave parent_id blank for root nodes or reference a distinct parent node.',
        );
      } else if (!nodeMap.has(node.parent_id)) {
        addIssue(
          issues,
          'nodes',
          rowNum,
          'parent_id',
          node.parent_id,
          `Missing parent_id "${node.parent_id}" for node "${node.node_id}".`,
          'Reference an existing node_id in parent_id.',
        );
      }
    }
  }

  // Parent cycle detection
  const visitedParent = new Set<string>();
  for (const node of nodes) {
    if (visitedParent.has(node.node_id)) continue;
    const stack = new Set<string>();
    let curr: PlanNode | undefined = node;
    while (curr && curr.parent_id !== null) {
      if (stack.has(curr.node_id)) {
        addIssue(
          issues,
          'nodes',
          nodeRowMap.get(curr.node_id) ?? 2,
          'parent_id',
          curr.parent_id,
          `Parent hierarchy cycle detected involving node "${curr.node_id}".`,
          'Break the circular parent_id chain so the hierarchy forms a tree/forest.',
        );
        break;
      }
      stack.add(curr.node_id);
      visitedParent.add(curr.node_id);
      curr = nodeMap.get(curr.parent_id);
    }
    if (curr) visitedParent.add(curr.node_id);
  }

  // 6. Parse `edges` and validate DAG
  const edges: PlanEdge[] = [];
  const edgeIdSet = new Set<string>();
  const edgePairSet = new Set<string>();

  for (const row of rawSheets.edges!.rows) {
    const edgeId = asTrimmedString(row.cells.edge_id);
    const fromId = asTrimmedString(row.cells.from_node_id);
    const toId = asTrimmedString(row.cells.to_node_id);
    const relRaw = asTrimmedString(row.cells.relationship);

    if (!edgeId) {
      addIssue(
        issues,
        'edges',
        row.rowNumber,
        'edge_id',
        row.cells.edge_id,
        'edge_id cannot be blank.',
        'Provide a unique edge_id.',
      );
      continue;
    }
    if (edgeIdSet.has(edgeId)) {
      addIssue(
        issues,
        'edges',
        row.rowNumber,
        'edge_id',
        edgeId,
        `Duplicate edge_id "${edgeId}".`,
        'Ensure every edge_id is unique.',
      );
      continue;
    }
    edgeIdSet.add(edgeId);

    if (!nodeMap.has(fromId)) {
      addIssue(
        issues,
        'edges',
        row.rowNumber,
        'from_node_id',
        fromId,
        `Unknown from_node_id "${fromId}".`,
        'Reference an existing node_id from the nodes sheet.',
      );
    }
    if (!nodeMap.has(toId)) {
      addIssue(
        issues,
        'edges',
        row.rowNumber,
        'to_node_id',
        toId,
        `Unknown to_node_id "${toId}".`,
        'Reference an existing node_id from the nodes sheet.',
      );
    }
    if (fromId && toId && fromId === toId) {
      addIssue(
        issues,
        'edges',
        row.rowNumber,
        'to_node_id',
        toId,
        `Self-loop detected on node "${fromId}".`,
        'Remove self-referencing edge.',
      );
    }

    const pairKey = `${fromId}->${toId}`;
    if (fromId && toId && edgePairSet.has(pairKey)) {
      addIssue(
        issues,
        'edges',
        row.rowNumber,
        'from_node_id',
        pairKey,
        `Duplicate directed edge "${fromId}" -> "${toId}".`,
        'Remove the duplicate edge between the same pair of nodes.',
      );
    }
    edgePairSet.add(pairKey);

    const relParsed = edgeRelationshipSchema.safeParse(relRaw);
    if (!relParsed.success) {
      addIssue(
        issues,
        'edges',
        row.rowNumber,
        'relationship',
        relRaw,
        `Invalid relationship "${relRaw}". Expected "recommended" or "requires".`,
        'Set relationship to "recommended" or "requires".',
      );
    }

    edges.push({
      plan_id: planId,
      edge_id: edgeId,
      from_node_id: fromId,
      to_node_id: toId,
      relationship: relParsed.success ? relParsed.data : 'recommended',
    });
  }

  // Kahn's algorithm for DAG cycle detection on valid edges
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  for (const node of nodes) {
    inDegree.set(node.node_id, 0);
    adj.set(node.node_id, []);
  }
  for (const edge of edges) {
    if (nodeMap.has(edge.from_node_id) && nodeMap.has(edge.to_node_id) && edge.from_node_id !== edge.to_node_id) {
      adj.get(edge.from_node_id)!.push(edge.to_node_id);
      inDegree.set(edge.to_node_id, (inDegree.get(edge.to_node_id) ?? 0) + 1);
    }
  }
  const queue: string[] = [];
  for (const [nid, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(nid);
  }
  let visitedCount = 0;
  while (queue.length > 0) {
    const curr = queue.shift()!;
    visitedCount += 1;
    for (const next of adj.get(curr) ?? []) {
      const nextDeg = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }
  if (visitedCount < nodes.length) {
    const cyclicNodes = Array.from(inDegree.entries())
      .filter(([, deg]) => deg > 0)
      .map(([nid]) => nid)
      .slice(0, 6);
    addIssue(
      issues,
      'edges',
      2,
      'from_node_id',
      cyclicNodes.join(', '),
      `Dependency cycle detected in edges involving nodes: ${cyclicNodes.join(', ')}.`,
      'Remove or reverse one edge in the cycle so prerequisites form a DAG.',
    );
  }

  // 7. Parse `tasks`
  const tasks: PlanTask[] = [];
  const taskIdSet = new Set<string>();
  const dsaCountByDate = new Map<string, number>();
  const sqlCountByDate = new Map<string, number>();

  for (const row of rawSheets.tasks!.rows) {
    const taskId = asTrimmedString(row.cells.task_id);
    const nodeId = asTrimmedString(row.cells.node_id);

    if (!taskId) {
      addIssue(
        issues,
        'tasks',
        row.rowNumber,
        'task_id',
        row.cells.task_id,
        'task_id cannot be blank.',
        'Provide a unique task_id.',
      );
      continue;
    }
    if (taskIdSet.has(taskId)) {
      addIssue(
        issues,
        'tasks',
        row.rowNumber,
        'task_id',
        taskId,
        `Duplicate task_id "${taskId}".`,
        'Ensure every task_id is unique.',
      );
      continue;
    }
    taskIdSet.add(taskId);

    if (!nodeMap.has(nodeId)) {
      addIssue(
        issues,
        'tasks',
        row.rowNumber,
        'node_id',
        nodeId,
        `Task "${taskId}" references missing node_id "${nodeId}".`,
        'Ensure node_id exists in the nodes sheet.',
      );
    }

    const taskTypeRaw = asTrimmedString(row.cells.task_type);
    const taskTypeParsed = taskTypeSchema.safeParse(taskTypeRaw);
    if (!taskTypeParsed.success) {
      addIssue(
        issues,
        'tasks',
        row.rowNumber,
        'task_type',
        taskTypeRaw,
        `Invalid task_type "${taskTypeRaw}".`,
        'Use one of: dsa_problem, sql_exercise, cs_lesson, system_design, project_milestone, mock_interview.',
      );
    }

    const scheduledDate = normalizeCellDate(row.cells.scheduled_date);
    const dueDate = normalizeCellDate(row.cells.due_date);
    if (!scheduledDate) {
      addIssue(
        issues,
        'tasks',
        row.rowNumber,
        'scheduled_date',
        row.cells.scheduled_date,
        'Invalid scheduled_date.',
        'Provide YYYY-MM-DD or valid Excel serial date.',
      );
    } else if (!dayDateSet.has(scheduledDate)) {
      addIssue(
        issues,
        'tasks',
        row.rowNumber,
        'scheduled_date',
        scheduledDate,
        `Task scheduled_date (${scheduledDate}) is not present in days sheet.`,
        'Schedule task on a valid plan date in the days sheet.',
      );
    }

    if (!dueDate) {
      addIssue(
        issues,
        'tasks',
        row.rowNumber,
        'due_date',
        row.cells.due_date,
        'Invalid due_date.',
        'Provide YYYY-MM-DD or valid Excel serial date.',
      );
    } else if (!dayDateSet.has(dueDate)) {
      addIssue(
        issues,
        'tasks',
        row.rowNumber,
        'due_date',
        dueDate,
        `Task due_date (${dueDate}) is not present in days sheet.`,
        'Set due_date to a valid plan date in the days sheet.',
      );
    }

    if (scheduledDate && dueDate && compareIsoDates(dueDate, scheduledDate) < 0) {
      addIssue(
        issues,
        'tasks',
        row.rowNumber,
        'due_date',
        dueDate,
        `Task due_date (${dueDate}) is before scheduled_date (${scheduledDate}).`,
        'Ensure due_date >= scheduled_date.',
      );
    }

    const diffRaw = asTrimmedString(row.cells.difficulty);
    const diffParsed = difficultySchema.safeParse(diffRaw);
    if (!diffParsed.success) {
      addIssue(
        issues,
        'tasks',
        row.rowNumber,
        'difficulty',
        diffRaw,
        `Invalid difficulty "${diffRaw}".`,
        'Use one of: easy, medium, hard, advanced.',
      );
    }

    const wsRaw = asTrimmedString(row.cells.workspace_type);
    const wsParsed = workspaceTypeSchema.safeParse(wsRaw);
    if (!wsParsed.success) {
      addIssue(
        issues,
        'tasks',
        row.rowNumber,
        'workspace_type',
        wsRaw,
        `Invalid workspace_type "${wsRaw}".`,
        'Use one of: code, sql, lesson, diagram, project, mock.',
      );
    }

    const estRaw = asTrimmedString(row.cells.estimated_minutes);
    let estimatedMinutes: number | null = null;
    if (estRaw !== '') {
      const parsedMin = parseStrictInteger(row.cells.estimated_minutes);
      if (parsedMin === null || parsedMin < 0) {
        addIssue(
          issues,
          'tasks',
          row.rowNumber,
          'estimated_minutes',
          row.cells.estimated_minutes,
          'Invalid estimated_minutes (must be integer >= 0 or blank).',
          'Leave blank or set a non-negative integer.',
        );
      } else {
        estimatedMinutes = parsedMin;
      }
    }

    const practiceUrlRaw = asTrimmedString(row.cells.practice_url);
    let practiceUrl: string | null = null;
    if (practiceUrlRaw !== '') {
      if (!isSafeHttpsUrl(practiceUrlRaw)) {
        addIssue(
          issues,
          'tasks',
          row.rowNumber,
          'practice_url',
          practiceUrlRaw,
          'practice_url must be a valid https:// URL or blank.',
          'Use an https:// URL or leave practice_url blank.',
        );
      } else {
        practiceUrl = practiceUrlRaw;
      }
    }

    const resIds = parseCsvIds(row.cells.resource_ids);
    for (const rid of resIds) {
      if (!resourceIdSet.has(rid)) {
        addIssue(
          issues,
          'tasks',
          row.rowNumber,
          'resource_ids',
          rid,
          `Unknown resource_id "${rid}" referenced by task "${taskId}".`,
          'Add this resource_id to resources or fix the reference.',
        );
      }
    }

    const taskType = taskTypeParsed.success ? taskTypeParsed.data : 'cs_lesson';
    if (scheduledDate) {
      if (taskType === 'dsa_problem') {
        dsaCountByDate.set(scheduledDate, (dsaCountByDate.get(scheduledDate) ?? 0) + 1);
      } else if (taskType === 'sql_exercise') {
        sqlCountByDate.set(scheduledDate, (sqlCountByDate.get(scheduledDate) ?? 0) + 1);
      }
    }

    tasks.push({
      plan_id: planId,
      task_id: taskId,
      node_id: nodeId,
      task_type: taskType,
      scheduled_date: scheduledDate ?? '',
      due_date: dueDate ?? '',
      title: asTrimmedString(row.cells.title),
      instructions: asTrimmedString(row.cells.instructions),
      difficulty: diffParsed.success ? diffParsed.data : 'medium',
      estimated_minutes: estimatedMinutes,
      practice_url: practiceUrl,
      resource_ids: resIds,
      completion_criteria: asTrimmedString(row.cells.completion_criteria),
      workspace_type: wsParsed.success ? wsParsed.data : 'lesson',
      notes: asTrimmedString(row.cells.notes),
    });
  }

  // Per-day DSA & SQL target count verification against scheduled tasks
  for (let i = 0; i < days.length; i += 1) {
    const day = days[i]!;
    const scheduledDsa = dsaCountByDate.get(day.date) ?? 0;
    const scheduledSql = sqlCountByDate.get(day.date) ?? 0;
    if (scheduledDsa !== day.dsa_target) {
      addIssue(
        issues,
        'days',
        i + 2,
        'dsa_target',
        day.dsa_target,
        `Date ${day.date} has dsa_target=${day.dsa_target} but ${scheduledDsa} dsa_problem task(s) scheduled.`,
        'Align days.dsa_target with the number of dsa_problem tasks scheduled on that date.',
      );
    }
    if (scheduledSql !== day.sql_target) {
      addIssue(
        issues,
        'days',
        i + 2,
        'sql_target',
        day.sql_target,
        `Date ${day.date} has sql_target=${day.sql_target} but ${scheduledSql} sql_exercise task(s) scheduled.`,
        'Align days.sql_target with the number of sql_exercise tasks scheduled on that date.',
      );
    }
  }

  // Aggregate counts & cross-check with meta
  const dsaTasks = tasks.filter((t) => t.task_type === 'dsa_problem').length;
  const sqlTasks = tasks.filter((t) => t.task_type === 'sql_exercise').length;
  const csTasks = tasks.filter((t) => t.task_type === 'cs_lesson').length;
  const designTasks = tasks.filter((t) => t.task_type === 'system_design').length;
  const milestoneTasks = tasks.filter((t) => t.task_type === 'project_milestone').length;
  const mockTasks = tasks.filter((t) => t.task_type === 'mock_interview').length;
  const totalPlannedHours = Number(
    days.reduce((sum, d) => sum + d.planned_hours, 0).toFixed(2),
  );
  const totalApplicationTarget = days.reduce((sum, d) => sum + d.application_target, 0);

  const checkMetaCount = (
    key: string,
    actual: number,
    metaVal: number,
    entityLabel: string,
  ) => {
    if (metaMap.has(key) && actual !== metaVal) {
      addIssue(
        issues,
        'meta',
        getMetaEntry(key)!.rowNumber,
        'value',
        metaVal,
        `meta.${key} (${metaVal}) does not match ${entityLabel} (${actual}).`,
        `Update meta.${key} to ${actual} or fix the underlying rows.`,
      );
    }
  };

  checkMetaCount('dsa_target', dsaTasks, meta.dsa_target, 'dsa_problem tasks');
  checkMetaCount('sql_target', sqlTasks, meta.sql_target, 'sql_exercise tasks');
  checkMetaCount('system_design_target', designTasks, meta.system_design_target, 'system_design tasks');
  checkMetaCount('mock_target', mockTasks, meta.mock_target, 'mock_interview tasks');
  checkMetaCount(
    'project_milestone_target',
    milestoneTasks,
    meta.project_milestone_target,
    'project_milestone tasks',
  );
  checkMetaCount(
    'application_target',
    totalApplicationTarget,
    meta.application_target,
    'sum of days.application_target',
  );

  // 8. Parse `sql_schema` & `schema`
  const sqlSchema: SqlSchemaColumn[] = [];
  for (const row of rawSheets.sql_schema!.rows) {
    const tableName = asTrimmedString(row.cells.table_name);
    const columnName = asTrimmedString(row.cells.column_name);
    const colType = asTrimmedString(row.cells.type);
    if (!tableName || !columnName || !colType) {
      addIssue(
        issues,
        'sql_schema',
        row.rowNumber,
        'table_name',
        `${tableName}.${columnName}`,
        'sql_schema rows require non-empty table_name, column_name, and type.',
        'Fill in table_name, column_name, and type.',
      );
      continue;
    }
    sqlSchema.push({
      plan_id: planId,
      table_name: tableName,
      column_name: columnName,
      type: colType,
    });
  }

  const schemaDocs: SchemaDocRow[] = rawSheets.schema!.rows.map((row) => ({
    sheet: asTrimmedString(row.cells.sheet),
    field: asTrimmedString(row.cells.field),
    type: asTrimmedString(row.cells.type),
    required: asTrimmedString(row.cells.required),
    validation_or_meaning: asTrimmedString(row.cells.validation_or_meaning),
  }));

  const hasErrors = issues.some((i) => i.severity === 'error');
  const counts = {
    days: days.length,
    nodes: nodes.length,
    edges: edges.length,
    tasks: tasks.length,
    resources: resources.length,
    sqlSchemaColumns: sqlSchema.length,
    dsaTasks,
    sqlTasks,
    csTasks,
    designTasks,
    milestoneTasks,
    mockTasks,
    totalPlannedHours,
    totalApplicationTarget,
  };

  let parsed: ParsedWorkbook | null = null;
  if (!hasErrors) {
    const fingerprint = await computeFingerprint({
      meta,
      days,
      nodes,
      edges,
      tasks,
      resources,
      sqlSchema,
    });
    parsed = {
      meta,
      days,
      nodes,
      edges,
      tasks,
      resources,
      sqlSchema,
      schemaDocs,
      fingerprint,
    };
  }

  return {
    valid: !hasErrors,
    issues,
    parsed,
    counts,
    dateRange:
      days.length > 0
        ? { start: days[0]!.date, end: days[days.length - 1]!.date }
        : metaStartDate && metaEndDate
          ? { start: metaStartDate, end: metaEndDate }
          : null,
    reimportDiff: null,
  };
}

function buildEmptyPreview(issues: ImportIssue[]): ImportPreviewResult {
  return {
    valid: false,
    issues,
    parsed: null,
    counts: {
      days: 0,
      nodes: 0,
      edges: 0,
      tasks: 0,
      resources: 0,
      sqlSchemaColumns: 0,
      dsaTasks: 0,
      sqlTasks: 0,
      csTasks: 0,
      designTasks: 0,
      milestoneTasks: 0,
      mockTasks: 0,
      totalPlannedHours: 0,
      totalApplicationTarget: 0,
    },
    dateRange: null,
    reimportDiff: null,
  };
}
