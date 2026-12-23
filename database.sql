create table users(
    id serial primary key,
    name varchar(150) not null ,
    password varchar(150) not null ,
    status varchar(150) not null default 'unverified'
        check ( status in ('unverified', 'active', 'blocked') ),
    email varchar(150) not null ,
    verification_token varchar(255) default Null,
    verification_expire_date timestamptz default Null,
    created_at timestamptz not null default current_timestamp,
    last_seen timestamptz not null default current_timestamp,
    position varchar(150),
    company varchar(150)
);

create unique index uq_idx_email on users(lower(email));
