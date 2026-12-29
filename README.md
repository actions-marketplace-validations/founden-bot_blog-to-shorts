# Blog to Shorts

A GitHub Action that turns every new blog post into a finished vertical video: a new script from the post, a narrator, filmed scenes, captions and music, in one MP4 for YouTube Shorts, TikTok and Reels.

It reads any RSS or Atom feed (WordPress, Ghost, Substack, Medium, Hugo, Jekyll, Astro and most others have one), so the blog does not have to live in the repository.

[![Four frames of the short made from the sample post: a clock with two minute hands, a woman running for a steam train, a train on a viaduct, a pocket watch](example/short.jpg)](https://axrsv1b9sa2ny4qv.public.blob.vercel-storage.com/b4f40234-39dd-481c-9dfa-442e1fb983ac/6eef7859-7a72-8f89-93d1-02622781afc9.mp4)

[Watch it](https://axrsv1b9sa2ny4qv.public.blob.vercel-storage.com/b4f40234-39dd-481c-9dfa-442e1fb983ac/6eef7859-7a72-8f89-93d1-02622781afc9.mp4): made from [this sample post](example/feed.xml) on 29 December 2026, unedited. It lasts 33 seconds, took 98 seconds to make and cost $1.53.

## Set it up

1. Create a key at [genmagic.co/get-api-key](https://genmagic.co/get-api-key?utm_source=github&utm_medium=action&utm_campaign=blog-to-shorts). No card is needed, and the free credit of a new account covers a first short of 10 seconds at 480p.
2. Save it as the repository secret `GENMAGIC_API_KEY` (Settings > Secrets and variables > Actions).
3. Add `.github/workflows/shorts.yml`:

```yaml
name: Blog to shorts
on:
  schedule:
    - cron: "17 8 * * *" # every morning, UTC
  workflow_dispatch:
    inputs:
      estimate-only:
        description: Only show what it would cost
        type: boolean
        default: true

concurrency: blog-to-shorts
permissions:
  contents: write # remembers which posts are done

jobs:
  shorts:
    runs-on: ubuntu-latest
    timeout-minutes: 60
    steps:
      - uses: actions/checkout@v7
      - id: shorts
        uses: founden-bot/blog-to-shorts@v1
        with:
          api-key: ${{ secrets.GENMAGIC_API_KEY }}
          feed: https://example.com/feed.xml
          seconds: 30
          max-cents: 200
          estimate-only: ${{ inputs.estimate-only || false }}
      - if: ${{ steps.shorts.outputs.count > 0 }}
        uses: actions/upload-artifact@v7
        with:
          name: shorts
          path: shorts/*.mp4
```

4. Open **Actions > Blog to shorts > Run workflow** and leave "Only show what it would cost" ticked. The run's summary shows the price of the newest post, and nothing is made.

From then on every scheduled run films what is new. The first real run films the newest post and leaves the rest of the archive alone.

## What it costs

You pay per video from prepaid credit, with no subscription. Prices for each length and size are on the [shorts page](https://genmagic.co/shorts-api?utm_source=github&utm_medium=action&utm_campaign=blog-to-shorts). `max-cents` is a ceiling: a short that would cost more is not filmed. A scene that fails is free, and a run that is cut off and repeated does not pay twice for one post.

## Settings

| Input | Default | |
| --- | --- | --- |
| `api-key` | | Your key, from a secret. Required |
| `feed` | | The address of an RSS or Atom feed. Required |
| `seconds` | 30 | 10 to 90 |
| `limit` | 1 | The most posts one run films |
| `max-cents` | | The most one short may cost, in cents |
| `language` | the post's | Such as Spanish: the script, the voice and the captions |
| `resolution` | 720p | 480p costs less |
| `aspect` | 9:16 | Or 1:1, 16:9 |
| `voice`, `music` | chosen | `music: none` leaves it out |
| `dir` | shorts | Where the videos go |
| `estimate-only` | false | Shows the price and makes nothing |
| `remember` | true | Commits the list of posts that are done |

## What you get back

| Output | |
| --- | --- |
| `count` | How many shorts this run made |
| `url`, `file`, `title` | The first one: its web address, its path in the workspace, its title |
| `shorts` | All of them as JSON, each with `post`, `link`, `title`, `url`, `file` and `cost_cents` |

Hand them to whatever posts for you. For example, a message to a Slack channel:

```yaml
      - if: ${{ steps.shorts.outputs.count > 0 }}
        env:
          HOOK: ${{ secrets.SLACK_WEBHOOK_URL }}
          TITLE: ${{ steps.shorts.outputs.title }}
          URL: ${{ steps.shorts.outputs.url }}
        run: jq -n '{text: "\(env.TITLE)\n\(env.URL)"}' | curl -sf -H "Content-Type: application/json" -d @- "$HOOK"
```

## Good to know

- A feed that holds only a summary gives a short about that summary. Feeds with the full text make better ones.
- GitHub starts scheduled runs a few minutes late when it is busy, and stops them in a public repository after 60 days without a commit.
- The script is written by AI from your post. Watch a short before you publish it.
- The same thing runs without GitHub: `npx genmagic feed https://example.com/feed.xml`.
- Prefer n8n, Make or Zapier? The [shorts page](https://genmagic.co/shorts-api?utm_source=github&utm_medium=action&utm_campaign=blog-to-shorts) has a ready workflow for each.

Questions: hello@genmagic.co. MIT licence.
