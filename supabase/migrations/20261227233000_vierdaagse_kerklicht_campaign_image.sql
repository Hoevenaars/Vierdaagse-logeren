-- Werkt alleen de beeldbeschrijving van de bestaande Kerklicht-campagne bij.
-- Het bestand zelf staat op hetzelfde pad: /partner-campaigns/kerklicht-kaarslicht.webp

update public.vierdaagse_partner_campaigns
   set image_alt = 'Strijkkwartet bij kaarslicht tijdens Kerklicht in het Kerkje van Persingen',
       updated_at = now()
 where id = 'kerklicht-2027';
