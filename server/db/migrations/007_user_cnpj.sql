-- A customer can be a person (CPF) or a company (CNPJ). The CPF column stays for card payments.

alter table users
  add column if not exists cnpj text check (cnpj is null or cnpj ~ '^[0-9]{14}$');

alter table businesses
  add column if not exists legal_name text;
