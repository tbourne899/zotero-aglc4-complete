# AGLC4 Complete for Zotero

A Zotero citation style for the *Australian Guide to Legal Citation* (4th edition), and a small plugin for the parts of the guide that a citation style cannot do.

This is an independent project. It is not made or endorsed by the publishers of the guide or by Zotero. Check your citations against the guide before you submit anything.

## Install

You need Zotero 7 or later. The plugin is tested on Zotero 10 for Windows with Microsoft Word. It is not tested on a Mac or with LibreOffice.

1. Download `aglc4-complete.csl` and `aglc4-spans.xpi` from the [latest release](https://github.com/tbourne899/zotero-aglc4-complete/releases/latest).
2. In Zotero, open **Settings > Cite**, select **+**, and choose `aglc4-complete.csl`.
3. Open **Tools > Plugins**, select the gear, select **Install Plugin From File**, and choose `aglc4-spans.xpi`.
4. In Word, open the Zotero tab, select **Document Preferences**, and choose **AGLC4 Complete**.

Zotero updates the plugin by itself. To update the style, download it again and repeat step 2.

## What the plugin does

It changes what is printed in documents that use AGLC4 Complete. It never changes your Zotero records or any other style.

| What you do | What prints | Rule |
|---|---|---|
| Type the page span `42-49` | 42–9 | 1.1.7 |
| Choose Section for a regulation, a court rule or a Bill | reg 5, r 5 or cl 5 | 3.2, 3.4 |
| Type a list or span with brackets or decimals, such as `92(1), (4)` | ss 92(1), (4) | 3.1.5 |
| Type the page `42` and the suffix `(Brennan J)` for a case | 42 (Brennan J), before the short title | 1.4.4, 2.4.1 |
| Insert a bibliography | Headings A to E, lettered in order with empty sections left out | 1.13 |
| Cite titles that start with "The" | Sorted by the next word | 1.13 |
| Cite works with the same first author | Sorted by the first name of the next author | 1.13 |

- Type the main **Bibliography** heading yourself. The plugin adds the section headings under it.
- A bibliography with sources from only one section has no section heading.
- For a tax section such as s 26-52, type `26\-52`.

## Item types

Zotero has no item type for some legal sources, so the style borrows types that are rarely used in legal work.

| Source | Zotero item type |
|---|---|
| Regulations, rules and other delegated legislation | Map |
| Treaties | Standard |
| UN, WTO and GATT documents | Dataset |
| Looseleaf services and company constitutions | Software |
| Gazettes and practice directions | Manuscript |
| Hansard, evidence and submissions | Hearing |
| Explanatory memoranda | Bill |
| Working papers, research papers and media releases | Preprint |
| Social media posts | Forum Post |

## Pinpoint labels

With the plugin, choose **Section** for Acts, regulations, rules and Bills. The plugin reads the item type and the title to choose the abbreviation:

- A Bill prints cl. An explanatory memorandum saved as a Bill prints s.
- A title that ends in Regulation or Regulations prints reg.
- A title that ends in Rule or Rules prints r.
- Anything else prints s, including laws with no jurisdiction and Canadian laws. United States laws keep their own form.

To override it, choose **Page** and type the whole pinpoint, such as `reg 5`.

Word's label list has no entry for some pinpoints, so these labels are borrowed. They also work without the plugin.

| To print | Choose this label |
|---|---|
| reg | Canon |
| cl | Equation |
| sch | Folio |
| div | Scene |
| ord | Opus |
| item | Issue |
| a list of sections, such as ss 92(1), (4) | Verse |
| a definition, such as (def 4) | Sub Verbo |

## Report a problem

Open an issue with the citation you expected, the citation you got, and the rule number. Leave out anything confidential.

## Licence

The plugin is under the MIT License. The style is under the Creative Commons Attribution-ShareAlike 3.0 licence.
