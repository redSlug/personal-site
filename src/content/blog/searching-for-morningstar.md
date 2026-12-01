---
title: "Searching for Morningstar"
description: "My family has Native American oral history and no agreement about it, so I used AI to build a private family tree with a history timeline to find out more."
pubDate: "Dec 01 2026"
heroImage: "https://images.bradleydettmer.me/blog/family-tree-tour-1-22s.jpg"
---

This Thanksgiving, I kept thinking about how for many people it's a time of mourning. My family has Native American oral history and folk practices. That includes pokeweed, a salve that got handed down, making dream catchers, going to powwows and the [Sunrise Gathering](https://www.theguardian.com/us-news/2018/nov/22/thanksgiving-native-american-sunrise-ceremony-alcatraz-occupation-protest), and a Native ancestor we knew as Morningstar, whom we talked about as children.

There's no consensus in my family about any of it, especially since we could not find an ancestor on the Dawes Rolls. I really wanted to get to the bottom of it, so I started building a family tree.

About 4 days later, the tree has 296 ancestors in it, a timeline that puts history next to my family's moves + Native migrations, and a private site that only approved relatives can open.

<figure>
<img src="https://images.bradleydettmer.me/blog/morningstar-about-this-tree-two-phones.png" alt="Two mock-up phone screens of the family tree app's About page, showing how the overview is laid out." style="width: 100%; margin: 0 auto; display: block;" />
<figcaption>A mock-up of the app's About page, showing how the overview is laid out. While building this app, I had the AI coding tool produce many mock-ups of designs so I could pick the best one.</figcaption>
</figure>

I wrote this to record what I built and to make it easier for you to build your own if you have unanswered questions about your family history. The [source code is on GitHub](https://github.com/redSlug/family-tree-app) in case you want to take a closer look at how I built it and use it for your own family tree. You can also see more screenshots on the [project page](/projects/family-tree-app).

## How I built it

First, I needed data, so I asked an AI coding tool to help navigate and cross-check records on many sites. Then I started giving it goals, like "find this person's parents," and an AI browser tool went to work. I think it catches discrepancies better than I do.

Once I had the data, I asked the AI coding tool to build an app that I could share with my family privately. I used the remote control feature to build and test from my phone while walking in the park and running errands.

## Keeping it private

This is the part I'm proudest of. The tree has sensitive information, so I wanted to make sure no one would have access who shouldn't.

- **Approved emails:** only people whose emails have been approved can get in.
- **One side per set of cousins:** I have two sets of cousins, and each only sees their own side.
- **Living people removed:** only people who died more than 10 years ago are in the tree. The living branches just say "descendant."

The code is public, but it holds no family information. The people, places, records and photos live in a separate private repo and storage bucket.

## Mapping journeys

The map overlays census data with tribal homelands, so I can see where my ancestors lived. A timeline tracks major Native American history alongside broader civil rights, labor, and public health milestones—including infant mortality rates.

This way I could see roughly where my ancestors were as major historical events unfolded around them.

<figure>
<video controls playsinline preload="metadata" poster="https://images.bradleydettmer.me/blog/family-tree-tour-1-22s.jpg" src="https://images.bradleydettmer.me/blog/family-tree-tour-1.mp4" style="width: 100%; display: block;"></video>
<figcaption>Walk through of the Demo Family Tree app, including ancestor placement during the Trail of Tears.</figcaption>
</figure>

I spent a lot of time on the ships. When a relative came over, a ship crosses the Atlantic on the timeline, and you can see who it was and click through to their story.

## Surprises

Many of my ancestors lived and worked in New York City. I never saw New York as part of my roots, but now I do.

Multiple documents also note an ancestor speaking a Native American language.

## Build your own

1. Start from [the repo](https://github.com/redSlug/family-tree-app).
2. Pick your LLM.
3. Set goals for the AI, like "find this person's parents."
4. Source every fact, because other people's trees can be wrong.
5. Do a privacy and security audit before you deploy.

## Honoring Native people today

I may never know whether the oral history in my family is true. However, I'm leaving the door open for more information. Relatives can upload things to the site, in case there's more to find. If you are my relative and you want access to the private site, please reach out, and I can share it with you.

I think it's important to honor Native Americans. The [First Nations Development Institute](https://www.firstnations.org/) and the [National Indian Child Welfare Association](https://www.nicwa.org/) are two places to start.
