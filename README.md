# jobx

A job board for students. jobx collects job ads from job boards and company career pages, extracts pay, hours, language level and location, and ranks every job against a personal profile.

**Website:** [jobx.meherabhosen.com](https://jobx.meherabhosen.com)

![The board with sample jobs](docs/board.png)

## Features

- **Board**: search, filters and map for student, side and tech jobs
- **Ranking**: a transparent score for each job, with pros, cons and missing information
- **Applications**: status, interviews, notes and reminders
- **Preparation**: knowledge check and study plan for each job
- **Insights**: requested skills, pay, language requirements, companies and application results

This repository contains the public version. It runs entirely in the browser: settings, saved jobs and applications are stored locally, and no account is required. AI matching, application documents and data collection are part of the private version.

## Architecture

```mermaid
flowchart LR
  sources["Job boards and<br/>career pages"] --> pipeline
  subgraph private["Private version"]
    pipeline["Data pipeline<br/>collect, parse, deduplicate"] --> db[("Postgres")]
    db <--> ai["AI pipeline<br/>read and compare"]
    db --> board["Private board"]
  end
  db -->|"facts and links"| file["jobs.json"]
  file --> browser
  subgraph public["This repository"]
    browser["Browser<br/>rank, filter, store"]
  end
```

| Layer | Technology |
|---|---|
| Data and AI pipelines | Cloudflare Workers, Durable Objects, scheduled every five minutes |
| Database | Supabase (Postgres 17, row level security) |
| Frontend | Plain JavaScript, HTML and CSS, without a framework |
| Delivery | GitHub Actions, static files on Cloudflare |

### How a job is ranked

```mermaid
flowchart LR
  ad["Job ad"] --> facts["Facts<br/>pay, hours, German,<br/>skills, place"]
  facts --> factors["Factors from 0 to 1<br/>distance, language,<br/>skills, pay, times"]
  profile["Profile and<br/>preferences"] --> factors
  factors --> score["Weighted score"]
  facts --> rules["Deal-breakers"] --> score
  age["Age of the ad"] --> score
```

Each factor has an adjustable weight. Jobs that break a deal-breaker move to the end of the list, with the reason shown.

## Structure

| Folder | Content |
|---|---|
| `web/` | Pages and scripts of the site |
| `web/board-data/` | Sample jobs and a sample review, all fictional |
| `ranking/` | Fact extraction and scoring, bundled into `web/rank.js` |

## Run locally

Requires Node.js 22 or later.

```
npm start
```

## License

Source available for private, non-commercial use. Commercial use, redistribution, hosting and use in other projects are not permitted. See [LICENSE](LICENSE).

## Contact

[GitHub](https://github.com/Mahrjose) · [LinkedIn](https://www.linkedin.com/in/mirzamahrabhossain/) · [Email](mailto:mahrjose.dev@gmail.com)
