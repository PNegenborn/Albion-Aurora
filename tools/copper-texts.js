// The texts that come with Copperplate. In here {b} {u} {w} switch a look on
// and off, {c} and {r} begin a paragraph in the middle or on the right, {p} is
// a new page. page: letters on a line, margin, lines, spacing, straight, numbers
'use strict';
module.exports = {
  GUIDE: { page: [64, 8, 56, 1, 1, 1], text: `{c}{w}Copperplate{w}
{c}a short walk through your new pen

You are reading a text, and you can spoil it as much as you like: the one on the disc stays as it is.

{b}Typing{b}
Just type. At the end of a line a word that does not fit goes to the next one by itself, so press RETURN only at the end of a paragraph. Try it here: put a few words in the middle of this sentence and watch the rest move up.

{b}Walking{b}
The cursor keys go a letter or a line. With CTRL they go a word or a whole screen. CTRL+G goes to the top or the end.

{b}Taking and putting{b}
Hold SHIFT and walk: what you pass turns blue. CTRL+C copies it, CTRL+X takes it away, and CTRL+V puts it down where the cursor is. That is also how you get back what you took away by mistake.

{b}Looks{b}
A letter in a box, such as the one before and after the word Looks, switches something on or off: B is bold, U is a {u}line under it{u}, W is {w}wide{w}. The boxes are not printed. Press F3 and a letter to make them. C puts a paragraph in the middle of the paper and R on the right.

{b}Paper{b}
The screen has forty letters on a line and the paper has up to eighty. Never mind: press F5 to see it as it will be on paper. F2 says how wide the lines are and whether they are straight on the right, as in this text. F4 and P print it.

{r}Mark Doyle
{r}the back office
` },
  REPLY: { page: [60, 10, 54, 1, 0, 0], text: `{b}Albion Micro Ltd{b}
Albion Works, Pollard Street
Ancoats, Manchester M4 7CV

{r}14th May 1985

Dear Mrs Entwistle,

Thank you for your letter about the tea.

Our engineer has looked at your Aurora with interest. He writes: "Two sugars, I think." The keys have been washed one by one and are all in their old places, except for the Q, which was not in the parcel. We have put in a new one.

The guarantee does not cover tea. It does not say a word about biscuits, however, and since we found those as well, we shall call it {u}a biscuit fault{u} and there is {b}nothing to pay{b}.

Your son's program was still in the memory when it came. We mean on the tape in the box. It is a good one. Tell him that line 140 can go.

Yours sincerely,



Harold Whitlam
Sales

{b}PS{b} This letter was written on an Aurora. Nothing was spilt.
` },
  MENU: { page: [48, 16, 56, 1, 0, 0], text: `{c}{w}{b}THE CHIP SHOP{b}{w}
{c}Fried by Stanley, sold by Denise

{b}Fish{b}
Cod\t\t\t\t95p
Haddock\t\t\t\t98p
Fishcake\t\t\t28p

{b}Not fish{b}
Chips\t\t\t\t32p
Meat and potato pie\t\t45p
Sausage\t\t\t\t30p
Mushy peas\t\t\t18p
Gravy\t\t\t\t15p
Scraps\t\t\t\tfree, just ask

{c}{u}Open until the fish is gone{u}

{c}Friday is busy. Know what you want
{c}{b}before{b} you get to the counter.
` },
};
