select json_build_object(
'subs',(select json_agg(json_build_object('w',left(winkel::text,8),'n',jsonb_array_length(coalesce(waarde->'subs','[]')),'host',(select json_agg(distinct split_part(split_part(s->>'endpoint','/',3),'.',2)) from jsonb_array_elements(coalesce(waarde->'subs','[]')) s),'keys',(select json_agg(distinct k) from jsonb_array_elements(coalesce(waarde->'subs','[]')) s, jsonb_object_keys(s) k))) from app_data where sleutel='prive:push'),
'team',(select json_agg(jsonb_array_length(coalesce(waarde->'subs','[]'))) from app_data where sleutel='pushteam'),
'plog',(select json_agg(json_build_object('w',left(winkel::text,8),'n',(select count(*) from jsonb_object_keys(coalesce(waarde->'verstuurd','{}'))),'upd',(select max(updated_at) from app_data b where b.winkel=a.winkel and b.sleutel='prive:pushlog'))) from app_data a where sleutel='prive:pushlog'),
'winkels',(select json_agg(json_build_object('w',left(id::text,8),'p',pakket,'x',extra,'slot',slot)) from winkels),
'cron',(select json_agg(json_build_object('j',jobname,'s',schedule,'a',active)) from cron.job),
'runs',(select json_agg(r) from (select j.jobname,d.status,left(d.return_message,80) m,d.start_time from cron.job_run_details d join cron.job j using(jobid) order by d.start_time desc limit 6) r),
'http',(select json_agg(r) from (select status_code,left(content::text,160) c,created from net._http_response order by created desc limit 6) r)
);
