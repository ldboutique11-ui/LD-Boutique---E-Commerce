-- Run once (replace the secret with the APP_SECRET value set in Vercel)
insert into private.admin_users(username, password_hash) values ('admin', extensions.crypt('123456', extensions.gen_salt('bf')))
  on conflict (username) do nothing;
insert into private.app_secret(id, secret) values (1, 'REPLACE_WITH_APP_SECRET') on conflict (id) do update set secret = excluded.secret;
