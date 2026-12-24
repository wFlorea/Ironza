# Photo scan test

Scores the meal photo scan on 41 meals whose foods were weighed, with the app's own prompt. Use it to judge a change to the
prompt or the model on all of them, not on one meal.

- **Run it:** add the `scan-test` label to a pull request. The scores arrive as a comment. It needs the `ANTHROPIC_API_KEY`
  repository secret, **costs real money** and stops at `SCAN_TEST_MAX_USD` (see `.github/workflows/scan-test.yml`).
- **Compare changes:** list the settings to try in `variants.ts`. Keep a change only when it helps over all the meals.
- **Read it:** "typical" is the median. "Leans" below 0% means it guesses too low. "Spread" is how far apart scans of the
  same photo are.
- **What it doesn't cover:** the photos are taken from above in American canteens. There is little breaded food, few sauces
  and no Romanian dishes, so weighed meals of those should be added to `meals.json` and `photos/`. This repository is public.

## Results so far (24 December 2026, v1.10.2)

| Settings | Typical calorie error | Within 20% | Cost per scan |
|---|---|---|---|
| Haiku 5.5, low effort (in the app) | 26% | 40% | $0.0009 |
| Sonnet 5.6, low effort | 34%, mostly too high | 29% | $0.018 |
| Haiku, told to size from the plate and not a usual serving | 29% | 41% | $0.001 |
| Haiku, medium effort | 31% | 41% | $0.0013 |
| Haiku, both | 25% | 46% | $0.0013 |

Meal by meal, none of the Haiku changes was reliably better than the app's settings. Scaling the first scan's grams to the
known total weight of the food took Sonnet from 33% to 17% and Haiku from 30% to 20% (less certain for Haiku).

The meals are picked at random across the calorie range from the test part of
[Nutrition5k](https://github.com/google-research-datasets/Nutrition5k) (Google Research,
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), leaving out plates that were cut off, repeated or contradicted
their own figures. The photos were converted to JPEG.
