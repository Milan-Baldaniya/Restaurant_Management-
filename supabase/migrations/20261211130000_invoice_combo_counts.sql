-- An invoice line names the dish and, in brackets, the chosen options. A combo's linked part with a count above 1 ("Roti x2") lost its count there, because the
-- live `invoice_issue` wrote only the English name of each choice (found by the kitchen/orders lane of the combo feature, docs/menu/combo-spec.md section 5).
-- This patches the live definition in place (read with pg_get_functiondef, one expression replaced; the migration fails and rolls back if the text it expects is
-- not there) and asserts that the function still carries its guards. Nothing else about an invoice changes: the amounts, the numbering and the buyer details are
-- untouched, and an invoice that was already issued is never rewritten.

do $$
declare
  v_old text;
  v_new text;
begin
  select pg_get_functiondef('public.invoice_issue(uuid,jsonb)'::regprocedure) into v_old;
  v_new := replace(
    v_old,
    $a$string_agg(x -> 'choiceName' ->> 'en', ', ' order by n)$a$,
    $b$string_agg((x -> 'choiceName' ->> 'en') || case when coalesce((x ->> 'qty')::integer, 1) > 1 then ' x' || (x ->> 'qty') else '' end, ', ' order by n)$b$);
  if v_new = v_old then
    raise exception 'invoice_issue: the option text this migration patches was not found, nothing was changed';
  end if;
  execute v_new;
end
$$;

do $$
declare
  d text;
begin
  select pg_get_functiondef('public.invoice_issue(uuid,jsonb)'::regprocedure) into d;
  if position('business-details-missing' in d) = 0 then raise exception 'invoice_issue lost its business-details guard'; end if;
  if position('''choiceName'' ->> ''en''' in d) = 0 or position('''qty''' in d) = 0 then raise exception 'invoice_issue does not write the count of a part'; end if;
end
$$;
