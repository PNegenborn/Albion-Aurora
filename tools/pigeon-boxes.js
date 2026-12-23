// The boxes that come with Pigeonhole, and the letter INVITE for Copperplate.
// sort: the number of the line they are sorted by, counted from 0
'use strict';
const t = (s) => s.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()));
module.exports = {
  boxes: {
    CLUB: { fields: ['First', 'Name', 'Street', 'Town', 'Telephone', 'Owes'], sort: 1, cards: t(`
Arthur|Pickles|3 Loom Street|Ancoats|061-496 0111|1.50
Beryl|Ogden|The Bobbin, Mill Lane|Hyde|061-496 0123|0
Colin|Pratt|18 Shuttle Row|Ancoats||12.00
Doreen|Kershaw|7 Lock View|Droylsden|061-496 0134|0
Edna|Bright|22 Weaver Street|Ancoats|061-496 0145|3.00
Frank|Holt|1 Station Yard|Hyde|061-496 0156|0
Gladys|Entwistle|40 Canal Bank|Droylsden|061-496 0167|1.50
Harold|Whitlam|||061-496 0184|0
Ivy|Schofield|9 Carder Street|Ancoats|061-496 0178|4.50
Jack|Turner|Narrowboat Patience||(when moored)|15.00
Ken|Oldroyd|66 Spindle Lane|Hyde|061-496 0189|0
Lily|Oldroyd|66 Spindle Lane|Hyde|061-496 0189|0
Mavis|Clegg|2 Chapel Fold|Droylsden|061-496 0190|1.50
Norman|Ashworth|Flat 10, Mill House|Ancoats||3.00`) },
    REPAIRS: { fields: ['Number', 'Name', 'Town', 'Fault', 'Cause', 'Days'], sort: 0, cards: t(`
1|Mr Clegg|Droylsden|No picture|Not plugged in|1
2|Mrs Entwistle|Droylsden|Keys stick|Tea|3
3|Master Pratt|Ancoats|Letters on their side|Television on its side|1
4|St Mary's School|Hyde|Smells of fish|Fish|6
5|Mr Holt|Hyde|Will not load|Tape of brass band|2
6|Miss Schofield|Ancoats|Space bar loose|Space Attack!|2
7|Mr Turner|the canal|Damp|The canal|14
8|Mrs Ogden|Hyde|No sound|Turned down|1
9|Mr Ashworth|Ancoats|Keys stick|Marmalade|4
10|Mrs Entwistle|Droylsden|Keys stick|Tea, again|3
11|Mr Oldroyd|Hyde|Too warm|Cat on top|1
12|Mrs Bright|Ancoats|Nothing wrong|Wanted a chat|1`) },
    TAPES: { fields: ['Title', 'By', 'Kind', 'Year', 'Stars'], sort: 0, cards: t(`
Borealis|Albion Micro|Game|1984|3
Space Attack!|Albion Micro|Game|1984|5
Albyman|Albion Micro|Game|1984|4
Hop It!|Manchester Magic|Game|1985|5
Chip Shop Panic|Manchester Magic|Game|1985|5
Blue Jax|Manchester Magic|Game|1985|4
Ship Canal|Manchester Magic|Game|1985|4
Bandstand|Manchester Magic|Music|1985|5
Forge|Albion Micro|Tool|1985|4
Ledger|Albion Micro|Office|1985|4
Copperplate|Albion Micro|Office|1985|5
Aurora Demo|Albion Micro|Demo|1984|3`) },
  },
  INVITE: { page: [60, 10, 54, 1, 0, 0], text: `{b}The Pollard Street Darts and Computer Club{b}

<First> <Name>
<Street>
<Town>

{r}2nd September 1985

Dear <First>,

The club begins again on {b}Thursday the 12th{b} at half past seven, in the room above the shop. There will be two boards, one Aurora and a plate of sandwiches.

Our books say that you owe us \`<Owes>. If that is nothing, thank you. If it is not, bring it along and we shall say no more about it.

Please do not throw darts at the Aurora. You know who you are.

Yours,


Kevin
` },
};
