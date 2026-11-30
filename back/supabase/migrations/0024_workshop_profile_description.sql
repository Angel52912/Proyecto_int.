-- 0024_workshop_profile_description: expone la descripción del taller en el perfil público (CU-02).
-- La columna existe desde 0023 y el artesano ya la edita; el RPC get_workshop_profile no la devolvía.
-- No cambia search_workshops, RLS, columnas ni endpoints: solo agrega la clave `description` al JSON del perfil.

create or replace function public.get_workshop_profile(
  p_workshop_id uuid,
  p_lat double precision default null,
  p_lng double precision default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role public.user_role;
  v_active boolean;
  v_w public.workshops;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  if p_workshop_id is null
     or (p_lat is null) <> (p_lng is null)
     or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'invalid_input';
  end if;
  select p.role, p.active into v_role, v_active from public.profiles p where p.id = v_uid;
  if not found then
    raise exception 'not_found';
  end if;
  if not v_active then
    raise exception 'inactive_user';
  end if;
  if v_role is distinct from 'client' then
    raise exception 'forbidden';
  end if;

  select * into v_w from public.workshops w where w.id = p_workshop_id and w.published and not w.suspended and private.workshop_owner_active(w.owner_id);
  if not found then
    raise exception 'not_found';
  end if;

  return jsonb_build_object(
    'id', v_w.id,
    'name', v_w.name,
    'address', v_w.address,
    'colonia', v_w.colonia,
    'postal_code', v_w.postal_code,
    'lat', v_w.lat,
    'lng', v_w.lng,
    'services', to_jsonb(v_w.services),
    'hours', v_w.hours,
    'price_from', v_w.price_from,
    'rating_avg', v_w.rating_avg,
    'rating_count', v_w.rating_count,
    'description', v_w.description,
    'distance_km', case when p_lat is null then null else private.distance_km(p_lat, p_lng, v_w.lat, v_w.lng) end,
    'is_open', private.is_workshop_open(v_w.hours),
    'photos', (
      select coalesce(
        jsonb_agg(jsonb_build_object('id', ph.id, 'path', ph.path, 'kind', ph.kind, 'sort', ph.sort)
                  order by (ph.kind = 'profile') desc, ph.created_at desc, ph.id),
        '[]'::jsonb
      )
        from public.workshop_photos ph
       where ph.workshop_id = v_w.id
    )
  );
end;
$$;
