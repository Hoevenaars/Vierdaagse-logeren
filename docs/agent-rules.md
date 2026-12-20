# Agentregels

Fase 1 bevat geen autonome agents. De policy-laag bestaat al zodat fase 2 (Verification Agent) geen herbouw nodig heeft.

## Autonomie

1. Volledig autonoom: hashes, last_verified, sitemap, deterministische prijsberekening.
2. Autonoom met logging: prijs/beschikbaarheid/voorzieningen bij hoge confidence.
3. Altijd review: nieuwe provider, verwijderen, commercie, juridische content, prijsdelta > 40%, confidence < 0.70.
4. Altijd weigeren: logo- of merkbestandswijzigingen (`logo`, `brand_asset`).

## Verboden

Agents mogen nooit prijzen, beschikbaarheid, reviews of ontbrekende voorzieningen verzinnen. Ontbrekende waarden zijn `null`.

AI mag nooit zelfstandig een logo genereren, aanpassen of vervangen. De toekomstige contentmachine laadt het logo uitsluitend vanuit de centrale merkbibliotheek in `src/lib/brand-assets.mjs`. Alleen paden op de allowlist `BRAND_ALLOWLIST` zijn toegestaan. Het officiële logo blijft `brand/master/logo-approved-reference.png` tot de eigenaar `brand/master/logo-master.svg` goedkeurt.

## Confidence

- meta description ≥ 0.80
- prijs ≥ 0.95 plus bron-URL
- beschikbaarheid ≥ 0.95 plus bron-URL
- provider verwijderen: nooit autonoom
- logo of merkbestand wijzigen: altijd `reject`

Zie `packages/mutation-policy` en `src/lib/brand-assets.mjs`.
