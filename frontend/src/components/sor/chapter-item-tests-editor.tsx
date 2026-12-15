import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { MasterTest } from '@/types/content';

export type DraftChapterItemTest = {
  key: string;
  linkId?: string;
  test_id: string;
  test_name: string;
  test_type: string;
  test_method: string;
  group_value: string;
  frequency: string;
  acceptance_criteria: string;
  reference: string;
  remark: string;
  sort_order: number;
};

type ColumnKind = 'material' | 'operation';

const fieldClass =
  'mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15';

function newKey() {
  return `draft-${crypto.randomUUID()}`;
}

function TestDraftCard({
  row,
  onChange,
  onMove,
  onRemove,
  canMoveUp,
  canMoveDown,
}: {
  row: DraftChapterItemTest;
  onChange: (next: DraftChapterItemTest) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  return (
    <article className="rounded-xl border border-line bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-sm font-extrabold text-navy">{row.test_name}</h4>
          <p className="mt-0.5 text-xs text-muted">
            Type: {row.test_type || '—'}
            {row.test_method ? ` · Method: ${row.test_method}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            aria-label="Move test up"
            disabled={!canMoveUp}
            className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-slate-100 disabled:opacity-30"
            onClick={() => onMove(-1)}
          >
            <ArrowUp size={14} />
          </button>
          <button
            type="button"
            aria-label="Move test down"
            disabled={!canMoveDown}
            className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-slate-100 disabled:opacity-30"
            onClick={() => onMove(1)}
          >
            <ArrowDown size={14} />
          </button>
          <button
            type="button"
            aria-label={`Remove ${row.test_name}`}
            className="grid h-7 w-7 place-items-center rounded-md text-rose-600 hover:bg-rose-50"
            onClick={onRemove}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <label className="mt-3 block text-xs font-bold uppercase tracking-wide text-muted">
        Frequency
        <textarea
          className={fieldClass}
          rows={2}
          value={row.frequency}
          onChange={(event) => onChange({ ...row, frequency: event.target.value })}
        />
      </label>
      <label className="mt-2 block text-xs font-bold uppercase tracking-wide text-muted">
        Reference
        <textarea
          className={fieldClass}
          rows={2}
          value={row.reference}
          onChange={(event) => onChange({ ...row, reference: event.target.value })}
        />
      </label>
      <label className="mt-2 block text-xs font-bold uppercase tracking-wide text-muted">
        Acceptance criteria
        <textarea
          className={fieldClass}
          rows={2}
          value={row.acceptance_criteria}
          onChange={(event) => onChange({ ...row, acceptance_criteria: event.target.value })}
        />
      </label>
      <label className="mt-2 block text-xs font-bold uppercase tracking-wide text-muted">
        Remark
        <textarea
          className={fieldClass}
          rows={2}
          value={row.remark}
          onChange={(event) => onChange({ ...row, remark: event.target.value })}
        />
      </label>
    </article>
  );
}

function EditorColumn({
  kind,
  title,
  selectLabel,
  groups,
  options,
  rows,
  masterTests,
  onAddGroup,
  onRemoveGroup,
  onAddTest,
  onChangeRow,
  onMoveRow,
  onRemoveRow,
}: {
  kind: ColumnKind;
  title: string;
  selectLabel: string;
  groups: string[];
  options: string[];
  rows: DraftChapterItemTest[];
  masterTests: MasterTest[];
  onAddGroup: (name: string) => void;
  onRemoveGroup: (name: string) => void;
  onAddTest: (groupValue: string, test: MasterTest) => void;
  onChangeRow: (row: DraftChapterItemTest) => void;
  onMoveRow: (groupValue: string, key: string, direction: -1 | 1) => void;
  onRemoveRow: (key: string) => void;
}) {
  const [groupPick, setGroupPick] = useState('');
  const [testPickByGroup, setTestPickByGroup] = useState<Record<string, string>>({});
  const availableGroups = options.filter((name) => !groups.includes(name));

  return (
    <div className="space-y-4 rounded-xl border border-line bg-slate-50/70 p-3 sm:p-4">
      <h3 className="text-sm font-extrabold text-navy">{title}</h3>
      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          value={groupPick}
          onChange={(event) => setGroupPick(event.target.value)}
          className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
        >
          <option value="">{selectLabel}</option>
          {availableGroups.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="inline-flex h-10 items-center justify-center gap-1 rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-slate-50"
          onClick={() => {
            const name = groupPick.trim();
            if (!name) return;
            onAddGroup(name);
            setGroupPick('');
          }}
        >
          <Plus size={15} />
          Add
        </button>
      </div>

      {groups.length ? (
        <ul className="flex flex-wrap gap-2">
          {groups.map((name) => (
            <li
              key={`${kind}-${name}`}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-900"
            >
              {name}
              <button
                type="button"
                aria-label={`Remove ${name}`}
                className="grid h-5 w-5 place-items-center rounded-full hover:bg-emerald-100"
                onClick={() => onRemoveGroup(name)}
              >
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted">Add a group to start linking tests.</p>
      )}

      {groups.map((groupValue) => {
        const groupRows = rows
          .filter((row) => row.group_value === groupValue)
          .sort((a, b) => a.sort_order - b.sort_order);
        const usedIds = new Set(groupRows.map((row) => row.test_id));
        const availableTests = masterTests.filter((test) => !usedIds.has(test.id));
        const testPick = testPickByGroup[groupValue] ?? '';

        return (
          <div key={`${kind}-tests-${groupValue}`} className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">
              {kind === 'material' ? `Tests for ${groupValue}` : `Tests during ${groupValue}`}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                value={testPick}
                onChange={(event) =>
                  setTestPickByGroup((current) => ({
                    ...current,
                    [groupValue]: event.target.value,
                  }))
                }
                className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
              >
                <option value="">Select test...</option>
                {availableTests.map((test) => (
                  <option key={test.id} value={test.id}>
                    {test.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="inline-flex h-10 items-center justify-center gap-1 rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-slate-50"
                onClick={() => {
                  const test = masterTests.find((item) => item.id === testPick);
                  if (!test) return;
                  onAddTest(groupValue, test);
                  setTestPickByGroup((current) => ({ ...current, [groupValue]: '' }));
                }}
              >
                <Plus size={15} />
                Add
              </button>
            </div>
            <div className="space-y-3">
              {groupRows.map((row, index) => (
                <TestDraftCard
                  key={row.key}
                  row={row}
                  canMoveUp={index > 0}
                  canMoveDown={index < groupRows.length - 1}
                  onChange={onChangeRow}
                  onMove={(direction) => onMoveRow(groupValue, row.key, direction)}
                  onRemove={() => onRemoveRow(row.key)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ChapterItemTestsEditor({
  materials,
  operations,
  materialOptions,
  operationOptions,
  rows,
  masterTests,
  onMaterialsChange,
  onOperationsChange,
  onRowsChange,
}: {
  materials: string[];
  operations: string[];
  materialOptions: string[];
  operationOptions: string[];
  rows: DraftChapterItemTest[];
  masterTests: MasterTest[];
  onMaterialsChange: (next: string[]) => void;
  onOperationsChange: (next: string[]) => void;
  onRowsChange: (next: DraftChapterItemTest[]) => void;
}) {
  const knownGroups = useMemo(() => new Set([...materials, ...operations]), [materials, operations]);

  function renumberGroup(list: DraftChapterItemTest[], groupValue: string) {
    let index = 0;
    return list.map((row) => {
      if (row.group_value !== groupValue) return row;
      const next = { ...row, sort_order: index };
      index += 1;
      return next;
    });
  }

  function addTest(groupValue: string, test: MasterTest) {
    const groupRows = rows.filter((row) => row.group_value === groupValue);
    onRowsChange([
      ...rows,
      {
        key: newKey(),
        test_id: test.id,
        test_name: test.name,
        test_type: test.test_type,
        test_method: test.method,
        group_value: groupValue,
        frequency: '',
        acceptance_criteria: '',
        reference: '',
        remark: '',
        sort_order: groupRows.length,
      },
    ]);
  }

  function changeRow(next: DraftChapterItemTest) {
    onRowsChange(rows.map((row) => (row.key === next.key ? next : row)));
  }

  function removeRow(key: string) {
    const target = rows.find((row) => row.key === key);
    const filtered = rows.filter((row) => row.key !== key);
    onRowsChange(target ? renumberGroup(filtered, target.group_value) : filtered);
  }

  function moveRow(groupValue: string, key: string, direction: -1 | 1) {
    const groupRows = rows
      .filter((row) => row.group_value === groupValue)
      .sort((a, b) => a.sort_order - b.sort_order);
    const index = groupRows.findIndex((row) => row.key === key);
    const swapWith = index + direction;
    if (index < 0 || swapWith < 0 || swapWith >= groupRows.length) return;
    const a = groupRows[index];
    const b = groupRows[swapWith];
    onRowsChange(
      rows.map((row) => {
        if (row.key === a.key) return { ...row, sort_order: b.sort_order };
        if (row.key === b.key) return { ...row, sort_order: a.sort_order };
        return row;
      }),
    );
  }

  function removeGroup(kind: ColumnKind, name: string) {
    if (kind === 'material') onMaterialsChange(materials.filter((item) => item !== name));
    else onOperationsChange(operations.filter((item) => item !== name));
    onRowsChange(rows.filter((row) => row.group_value !== name));
  }

  const orphanRows = rows.filter((row) => !knownGroups.has(row.group_value));

  return (
    <section className="overflow-hidden rounded-xl border border-line">
      <div className="bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white">
        Quality Control Tests
      </div>
      <div className="space-y-4 bg-white p-3 sm:p-4">
        <p className="text-xs leading-5 text-muted">
          Tip: In Frequency, Reference, Acceptance criteria, or Remark, wrap text as{' '}
          {'[<label>|<acceptance criteria name>]'} to turn it into a link. Save replaces the full
          linked test set for this item.
        </p>

        <div className="grid gap-4 xl:grid-cols-2">
          <EditorColumn
            kind="material"
            title="Test for Materials"
            selectLabel="Select material..."
            groups={materials}
            options={materialOptions}
            rows={rows}
            masterTests={masterTests}
            onAddGroup={(name) => {
              if (!materials.includes(name)) onMaterialsChange([...materials, name]);
            }}
            onRemoveGroup={(name) => removeGroup('material', name)}
            onAddTest={addTest}
            onChangeRow={changeRow}
            onMoveRow={moveRow}
            onRemoveRow={removeRow}
          />
          <EditorColumn
            kind="operation"
            title="Test during Construction Operations"
            selectLabel="Select construction operation..."
            groups={operations}
            options={operationOptions}
            rows={rows}
            masterTests={masterTests}
            onAddGroup={(name) => {
              if (!operations.includes(name)) onOperationsChange([...operations, name]);
            }}
            onRemoveGroup={(name) => removeGroup('operation', name)}
            onAddTest={addTest}
            onChangeRow={changeRow}
            onMoveRow={moveRow}
            onRemoveRow={removeRow}
          />
        </div>

        {orphanRows.length ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
              Tests in other groups
            </p>
            <p className="mt-1 text-xs text-amber-900">
              These rows use a group value that is not in materials or construction operations.
              Remove them or add the matching group before saving.
            </p>
            <div className="mt-3 space-y-3">
              {orphanRows.map((row) => (
                <TestDraftCard
                  key={row.key}
                  row={row}
                  canMoveUp={false}
                  canMoveDown={false}
                  onChange={changeRow}
                  onMove={() => undefined}
                  onRemove={() => removeRow(row.key)}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function draftsFromGrouped(
  groups: { group_value: string; tests: Array<{
    id: string;
    test_id: string;
    test_name: string;
    test_type?: string | null;
    test_method?: string | null;
    frequency?: string | null;
    acceptance_criteria?: string | null;
    reference?: string | null;
    remark?: string | null;
    sort_order: number;
  }> }[],
): DraftChapterItemTest[] {
  const drafts: DraftChapterItemTest[] = [];
  for (const group of groups) {
    const value = group.group_value?.trim() || 'Ungrouped';
    const tests = [...(group.tests ?? [])].sort((a, b) => a.sort_order - b.sort_order);
    tests.forEach((test, index) => {
      drafts.push({
        key: test.id || newKey(),
        linkId: test.id,
        test_id: test.test_id,
        test_name: test.test_name,
        test_type: test.test_type?.trim() || '',
        test_method: test.test_method?.trim() || '',
        group_value: value,
        frequency: test.frequency ?? '',
        acceptance_criteria: test.acceptance_criteria ?? '',
        reference: test.reference ?? '',
        remark: test.remark ?? '',
        sort_order: index,
      });
    });
  }
  return drafts;
}

export function draftsToReplaceRows(rows: DraftChapterItemTest[]) {
  return [...rows]
    .sort((a, b) => a.group_value.localeCompare(b.group_value) || a.sort_order - b.sort_order)
    .map((row, index) => ({
      test_id: row.test_id,
      group_value: row.group_value,
      frequency: row.frequency.trim(),
      acceptance_criteria: row.acceptance_criteria.trim(),
      reference: row.reference.trim(),
      remark: row.remark.trim(),
      sort_order: index,
    }));
}
