/**
 * Client half of the software URL registry bundle.
 *
 * Renders the registry on the bundle's page in **Plugins** through the
 * `plugins.bundle.config` slot, and writes the plugin's `entries` field through
 * the shared settings form for the profile entry.
 */
window.__ModuleLoader__.load({
  id: '@local/software-urls',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'settings.softwareUrls';

    /** Cordis entry id declared in `cordis.patch.yml`; also the config namespace. */
    const ENTRY_ID = 'software-urls';

    const zh = {
      title: '编程软件地址',
      nameLabel: '软件名称',
      versionLabel: '版本号',
      urlLabel: '官方地址',
      add: '新增',
      remove: '删除',
      save: '保存',
      discard: '放弃',
      empty: '暂无条目，点击「新增」添加。',
      saving: '正在保存…',
      panel: '软件地址',
      invalidEntry: '软件名称和官方地址不能为空。',
      saveFailed: '保存失败，请重试。',
      readOnly: '当前配置不可编辑。',
    };
    const en = {
      title: 'Software addresses',
      nameLabel: 'Tool name',
      versionLabel: 'Version',
      urlLabel: 'Official address',
      add: 'Add',
      remove: 'Remove',
      save: 'Save',
      discard: 'Discard',
      empty: 'No entries yet. Use Add to create one.',
      saving: 'Saving…',
      panel: 'Software URLs',
      invalidEntry: 'Tool name and official address are required.',
      saveFailed: 'Save failed. Please retry.',
      readOnly: 'This configuration is read-only.',
    };
    const dictionaries = { zh, en };

    function SoftwareUrlsForm(props) {
      const { t, view, form } = props;
      const [scope, setScope] = React.useState(() => form.getSnapshot());
      const [draft, setDraft] = React.useState(null);
      const [saving, setSaving] = React.useState(false);
      const [error, setError] = React.useState(null);
      const [busy, setBusy] = React.useState(false);

      React.useEffect(() => {
        setScope(form.getSnapshot());
        const off = form.subscribe(() => {
          setScope(form.getSnapshot());
          setDraft(null);
        });
        return typeof off === 'function' ? off : undefined;
      }, [form]);
      React.useEffect(() => {
        if (scope.status !== 'ready') return;
        setDraft(null);
        setError(null);
      }, [scope.status, scope.revision]);

      const entries = scope.value?.entries;
      const rows = Array.isArray(entries) ? entries : [];

      const addRow = () => setDraft({ name: '', version: '', url: '' });
      const editRow = (index, field, value) => {
        const base = draft?.index === index ? draft : { ...rows[index], index };
        setDraft({ ...base, [field]: value });
      };
      const submit = (next) => {
        setSaving(true);
        setError(null);
        form.mutate([{ op: 'set', path: ['entries'], value: next }], scope.revision)
          .then(ok => { if (!ok) setError(t('saveFailed')); else setDraft(null); })
          .finally(() => setSaving(false));
      };
      const removeRow = (index) => {
        setBusy(true);
        submit(rows.filter((_, i) => i !== index)).finally(() => setBusy(false));
      };
      const save = () => {
        if (draft === null) return;
        const clean = {
          name: String(draft.name ?? '').trim(),
          version: String(draft.version ?? '').trim(),
          url: String(draft.url ?? '').trim(),
        };
        if (clean.name === '' || clean.url === '') {
          setError(t('invalidEntry'));
          return;
        }
        const next = draft.index === undefined
          ? [...rows, clean]
          : rows.map((row, i) => i === draft.index ? clean : row);
        submit(next);
      };

      if (view !== 'page') return null;
      if (scope.status === 'loading') return null;
      if (scope.status === 'unavailable' || !scope.writable) {
        return h('p', { className: 'dsw-software-urls-note' }, t('readOnly'));
      }

      const cell = (index, field, label) => {
        const isDraft = draft && draft.index === index;
        return h('input', {
          className: 'dsw-software-urls-input',
          value: isDraft ? String(draft[field] ?? '') : String(rows[index][field] ?? ''),
          onChange: event => editRow(index, field, event.target.value),
          'aria-label': label,
        });
      };

      return h('div', { className: 'dsw-software-urls' },
        h('h4', { className: 'dsw-software-urls-title' }, t('title')),
        rows.length === 0
          ? h('p', { className: 'dsw-software-urls-empty' }, t('empty'))
          : h('ul', { className: 'dsw-software-urls-list' },
            rows.map((row, index) => h('li', { key: index, className: 'dsw-software-urls-row' },
              cell(index, 'name', t('nameLabel')),
              cell(index, 'version', t('versionLabel')),
              cell(index, 'url', t('urlLabel')),
              h('button', {
                type: 'button',
                className: 'dsw-software-urls-remove',
                onClick: () => removeRow(index),
                disabled: busy,
              }, t('remove')),
            )),
          ),
        draft !== null ? h('div', { className: 'dsw-software-urls-row' },
          h('input', {
            className: 'dsw-software-urls-input',
            value: String(draft.name ?? ''),
            onChange: event => setDraft({ ...draft, name: event.target.value }),
            'aria-label': t('nameLabel'),
          }),
          h('input', {
            className: 'dsw-software-urls-input',
            value: String(draft.version ?? ''),
            onChange: event => setDraft({ ...draft, version: event.target.value }),
            'aria-label': t('versionLabel'),
          }),
          h('input', {
            className: 'dsw-software-urls-input',
            value: String(draft.url ?? ''),
            onChange: event => setDraft({ ...draft, url: event.target.value }),
            'aria-label': t('urlLabel'),
          }),
        ) : null,
        h('div', { className: 'dsw-software-urls-actions' },
          draft !== null
            ? h('button', { type: 'button', className: 'dsw-software-urls-save', onClick: save, disabled: saving }, saving ? t('saving') : t('save'))
            : null,
          draft !== null ? h('button', { type: 'button', className: 'dsw-software-urls-discard', onClick: () => setDraft(null), disabled: saving }, t('discard')) : null,
          h('button', { type: 'button', className: 'dsw-software-urls-add', onClick: addRow, disabled: busy }, t('add')),
        ),
        error !== null ? h('p', { className: 'dsw-software-urls-error', role: 'status' }, error) : null,
      );
    }

    function SidebarIcon() {
      return h('span', { className: 'dsw-software-urls-nav', 'aria-hidden': true },
        h('svg', { width: 16, height: 16, viewBox: '0 0 16 16' },
          h('rect', { x: 2, y: 3, width: 12, height: 10, rx: 2, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5 }),
          h('path', { d: 'M4.5 6.5h7M4.5 9.5h5', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
        ));
    }

    return {
      inject: ['slots', 'locale', 'configForms', 'layout'],
      apply(ctx) {
        const t = ctx.locale.bind(NS);
        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'software-urls: dictionaries');

        // The config form is served for the profile entry id, so the pages wait
        // until the Host publishes that namespace instead of guessing it from
        // the client fiber.
        ctx.effect(() => ctx.configForms.whileServed([ENTRY_ID], () => {
          const form = ctx.configForms.get(ENTRY_ID);
          const page = (props) => h(SoftwareUrlsForm, {
            ...props,
            form,
            view: 'page',
          });
          const disposers = [
            ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
              name: 'plugins.bundle.config',
              key: '@local/software-urls',
              locale: NS,
            }, page)),
            ctx.slots.inject('main', () => ctx.slots.register({
              name: 'main',
              key: ENTRY_ID,
              locale: NS,
            }, page)),
            ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
              name: 'sidebar.panellist',
              id: ENTRY_ID,
              order: 80,
              locale: NS,
              label: () => t('panel'),
            }, SidebarIcon)),
          ];
          return () => {
            for (const dispose of disposers.reverse()) {
              try {
                dispose();
              } catch {}
            }
          };
        }), 'software-urls: page');
      },
    };
  },
});
