10 REM ** KALEIDOSCOPE ** rectangles in random colours
20 REM after scope3.bsk; ESC or any key stops it
30 MODE 3:BORDER 0:COLOUR 15,0:CLS
40 cx=64:cy=96:w=10
50 REPEAT
60 sx=RND(5):sy=RND(8)
70 wx=sx*(RND(5)-1):wy=sy*(RND(5)-1)
90 REPEAT
100 MOVE cx-wx,cy-wy:DRAW cx+wx,cy-wy:DRAW cx+wx,cy+wy:DRAW cx-wx,cy+wy:DRAW cx-wx,cy-wy
110 IF w=0 THEN PROC colour ELSE w=w-1
120 wx=wx+sx:wy=wy+sy
140 UNTIL wx>cx OR wy>cy
160 UNTIL INKEY$<>""
170 MODE 0:END
1000 DEF PROC colour
1010 GCOLOUR RND(15)
1020 IF RND(20)>1 THEN w=RND(15):ENDPROC
1030 IF RND(3)>1 THEN w=25+RND(75):ENDPROC
1040 IF RND(3)>1 THEN w=75+RND(125):ENDPROC
1050 GCOLOUR 0:w=75+RND(175)
1060 ENDPROC
