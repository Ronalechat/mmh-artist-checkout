# Instructions For Miles: Add Resend DNS Records In HostGator/cPanel

Hi Miles,

To send automated booking emails from `hello@mmhartist.com`, Resend needs a few DNS records added for `mmhartist.com`.

You do not need to hand over HostGator access if you would rather keep that private. We can give you the exact records, and you can add them yourself.

## What We Need From You

Please add the DNS records we send you exactly as written.

The records will look like a small table with:

```text
Type
Name / Host
Value / Record
TTL
```

They will probably include `TXT` and `CNAME` records for SPF/DKIM, and possibly a DMARC `TXT` record.

## Where To Add Them In HostGator/cPanel

1. Log in to HostGator.
2. Open cPanel.
3. Find the `Domains` section.
4. Click `Zone Editor`.
5. Find `mmhartist.com`.
6. Click `Manage`.
7. Click `+ Add Record`.
8. For each record we send:
   - choose the matching `Type`, such as `TXT` or `CNAME`
   - paste the `Name` / `Host`
   - paste the `Value` / `Record`
   - leave TTL as the default if you are unsure
   - click `Save Record` or `Add Record`

## Important Notes

- Do not delete or change existing records unless we specifically say to.
- If cPanel automatically adds `.mmhartist.com` to the end of a name, that is usually normal.
- If cPanel rejects a full record name, try entering only the left part. For example, if Resend gives `resend._domainkey.mmhartist.com`, cPanel may only want `resend._domainkey`.
- DNS changes can take a while to show up. It is common for verification to take minutes, and sometimes up to 24 hours.

## After You Add Them

Let Michael know once the records are saved. Then we will click `Verify DNS Records` in Resend and check whether the sender domain is ready.
