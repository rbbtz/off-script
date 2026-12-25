# Off Script

**What did the support bot make up?**

[Open the live page](https://rbbtz.github.io/off-script/)

![A support chat where the word website is marked, because nothing the bot was given mentions one](docs/screenshot.png)

## The problem

A support bot sounds sure when it is wrong. In 2024 a tribunal made Air Canada honor a refund rule that [its chatbot had invented](https://www.richpanel.com/learn/ai-hallucination-defense).

Teams test whether a bot finishes the job. Fewer check whether it said something nobody told it.

## What I found

I checked 4,592 recorded support calls by seven AI models. The bots were told not to give information that nobody gave them.

| | |
|---|---|
| Calls where a bot pointed a customer to something its rules never mention | 158 |
| Most common invention | "our website or app", 80 times |
| Highest | Claude Opus 4.5, 34 of 656 calls |
| Lowest | GPT-5.2, 1 of 656 calls |

They almost never invented a number. Only one made-up delivery time turned up.

## Who it is for

**Primary user:** the product manager about to launch a support bot.

**Job to be done:** show me what it promises that we never agreed to.

## How it works

The checker keeps a list of what the bot has been given so far: the policy, the customer's words and any system lookups. When the bot names a place to go or a time limit that is not on the list, it gets a mark.

- [`src/core.js`](src/core.js) holds the checker.
- [`scripts/survey.mjs`](scripts/survey.mjs) runs it over the recordings.
- [`data/flagged.json`](data/flagged.json) has every line it marked, with my verdict.

## How I checked it

I read all 175 marked lines and disagreed with 8, so it was right 95% of the time. Those 8 are left out of the figures above. I did not read the calls with no mark, so I cannot say how much it missed.

## Decisions worth explaining

- **The bot's own words never count as a source.** Otherwise one invention would excuse the next. The first version got this wrong.
- **"I do not have a tracking number" is not an invention.** Neither is a parcel carrier's website, because carriers do have one.
- **Rules, not another AI.** Anyone can see why a line was marked.

## What it cannot tell you

- Everything a bot can make up. It knows eight kinds of place and one kind of promise.
- Whether real shops see the same rate. These shops are invented and an AI plays the customer.
- Which model is best. This is one habit out of many.

## Design

The colors come from one set in _A Dictionary of Color Combinations_, which Sanzo Wada began in the 1930s. Every project of mine uses the same set. The typeface is Google Sans Flex, under the SIL Open Font License.

## Run it

```
python3 -m http.server
npm test
```

## Sources

Recordings from [tau2-bench](https://github.com/sierra-research/tau2-bench) by Sierra Research, MIT License. The shop on the page is invented. MIT license.
