const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { PGlite } = require(process.env.PGLITE_MODULE_PATH || '@electric-sql/pglite')

const migrations = join(__dirname, '..', 'migrations')
const read = name => readFileSync(join(migrations, name), 'utf8')
const matchStatements = (sql, pattern) => [...sql.matchAll(pattern)].map(match => match[0]).join('\n')

async function verify() {
  const db = await PGlite.create()
  const first = '00000000-0000-4000-8000-000000000001'
  const second = '00000000-0000-4000-8000-000000000002'
  try {
    await db.exec(`
      CREATE ROLE authenticated;
      CREATE ROLE anon;
      CREATE TABLE public.academies (id uuid PRIMARY KEY);
      CREATE TABLE public.inventory_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), academy_id uuid NOT NULL, category text NOT NULL);
      CREATE TABLE public.account_entries (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), academy_id uuid NOT NULL, category text NOT NULL);
      CREATE FUNCTION public.get_my_academy_id() RETURNS uuid LANGUAGE sql STABLE
        AS $$ SELECT nullif(current_setting('fixture.academy', true), '')::uuid $$;
      CREATE TYPE public.staff_role AS ENUM ('owner', 'manager', 'accountant', 'coach');
      CREATE FUNCTION public.get_my_role() RETURNS public.staff_role LANGUAGE sql STABLE
        AS $$ SELECT nullif(current_setting('fixture.staff_role', true), '')::public.staff_role $$;
      ${matchStatements(read('20261130000002_tables.sql'), /(?:CREATE TABLE|ALTER TABLE) public\.custom_expense_categories\b[\s\S]*?;/g)}
      ${matchStatements(read('20261130000003_constraints_and_indexes.sql'), /ALTER TABLE public\.custom_expense_categories\b[\s\S]*?;/g)}
      ${matchStatements(read('20261130000006_policies_and_grants.sql'), /CREATE POLICY "custom_expense_categories_[^"]+"[\s\S]*?;/g)}
      GRANT ALL ON public.custom_expense_categories TO authenticated, anon;
      INSERT INTO public.academies VALUES ('${first}'), ('${second}');
      INSERT INTO public.inventory_items (academy_id, category)
        VALUES ('${first}', 'Grips'), ('${first}', ' grips '), ('${first}', 'Footwear'), ('${second}', 'Grips');
      INSERT INTO public.account_entries (academy_id, category) VALUES ('${first}', 'Utilities Legacy');
      INSERT INTO public.custom_expense_categories (academy_id, name)
        VALUES ('${first}', 'Utilities Legacy'), ('${first}', 'UTILITIES LEGACY'), ('${second}', 'Utilities Legacy');
    `)
    await db.exec(read('20261207000001_manage_custom_categories.sql'))

    const list = async (table, active = false) => (await db.query(
      `SELECT name FROM public.${table} ${active ? 'WHERE archived_at IS NULL' : ''} ORDER BY name`,
    )).rows.map(row => row.name)
    const inventory = 'custom_inventory_categories'
    const expense = 'custom_expense_categories'
    await db.exec(`SET ROLE authenticated; SET fixture.academy = '${first}'; SET fixture.staff_role = 'manager';`)
    assert.deepEqual(await list(inventory), ['Grips'])
    assert.deepEqual(await list(expense), ['UTILITIES LEGACY', 'Utilities Legacy'])
    for (const table of [inventory, expense]) {
      await db.query(`INSERT INTO public.${table} (academy_id, name) VALUES ($1, 'Fixtures')`, [first])
      await assert.rejects(db.query(`INSERT INTO public.${table} (academy_id, name) VALUES ($1, ' fixtures ')`, [first]), { code: '23505' })
      const foreign = await db.query(`UPDATE public.${table} SET name = 'Wrong academy' WHERE academy_id = $1 RETURNING name`, [second])
      assert.deepEqual(foreign.rows, [])
      await assert.rejects(db.query(`INSERT INTO public.${table} (academy_id, name) VALUES ($1, 'Foreign')`, [second]), { code: '42501' })
      await assert.rejects(db.query(`UPDATE public.${table} SET academy_id = $1`, [second]), { code: '42501' })
      await assert.rejects(db.exec(`DELETE FROM public.${table}`), { code: '42501' })
    }

    await db.exec(`
      UPDATE public.custom_inventory_categories SET name = 'Racket grips' WHERE name = 'Grips';
      UPDATE public.custom_expense_categories SET name = 'Court utilities' WHERE name = 'Utilities Legacy';
    `)
    assert((await list(inventory, true)).includes('Racket grips'))
    assert((await list(expense, true)).includes('Court utilities'))
    for (const [table, name] of [[inventory, 'Racket grips'], [expense, 'Court utilities']]) {
      await db.query(`UPDATE public.${table} SET archived_at = now() WHERE name = $1`, [name])
      assert(!(await list(table, true)).includes(name))
      assert((await list(table)).includes(name))
      await assert.rejects(db.query(`INSERT INTO public.${table} (academy_id, name) VALUES ($1, $2)`, [first, name.toLowerCase()]), { code: '23505' })
      await db.query(`UPDATE public.${table} SET archived_at = NULL WHERE name = $1`, [name])
      assert((await list(table, true)).includes(name))
    }

    await db.exec("SET fixture.staff_role = 'accountant'")
    await db.query('INSERT INTO public.custom_expense_categories (academy_id, name) VALUES ($1, $2)', [first, 'Travel'])
    const edit = await db.query("UPDATE public.custom_expense_categories SET archived_at = now() WHERE name = 'Travel' RETURNING name")
    assert.deepEqual(edit.rows, [])
    assert((await list(expense, true)).includes('Travel'))
    await assert.rejects(db.query('INSERT INTO public.custom_inventory_categories (academy_id, name) VALUES ($1, $2)', [first, 'Travel']), { code: '42501' })
    assert((await list(inventory)).includes('Racket grips'))
    await db.exec(`SET fixture.academy = '${second}'; SET fixture.staff_role = 'owner';`)
    assert.deepEqual(await list(inventory), ['Grips'])
    assert.deepEqual(await list(expense), ['Utilities Legacy'])

    await db.exec('RESET ROLE')
    assert.deepEqual((await db.query('SELECT category FROM public.inventory_items WHERE academy_id = $1 ORDER BY category', [first])).rows.map(row => row.category),
      [' grips ', 'Footwear', 'Grips'])
    assert.deepEqual((await db.query('SELECT category FROM public.account_entries')).rows, [{ category: 'Utilities Legacy' }])
    console.log('PASS: inventory backfill, tenant and role isolation, reserved names, archive and restore, and preserved record labels')
  } finally {
    await db.close()
  }
}

verify().catch(error => { console.error(error); process.exitCode = 1 })
