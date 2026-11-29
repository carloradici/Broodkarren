select string_agg(r::text, ' | ') uitkomst from inbraaktest.t() r;
