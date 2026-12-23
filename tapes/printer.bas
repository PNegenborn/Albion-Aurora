10 REM PRINTER
20 REM (C) 1985 Albion Micro
30 HIMEM &BF00
40 MODE 0:PRINT "The DP-1 and BASIC":PRINT
50 IF (IN(&50) AND 1)=1 THEN PRINT "Is the printer there, and is it on?":END
60 e$=CHR$(27)
70 PRINT "Letters"
80 PROC lp(e$+"@"+CHR$(14)+"HELLO, PAPER"+CHR$(20))
90 PROC lp("")
100 PROC lp("This is how it writes. "+e$+"EThis is bold"+e$+"F, "+e$+"-1this has a line"+e$+"-0,")
110 PROC lp(CHR$(15)+"and this is so small that 132 letters fit on one line."+CHR$(18))
120 PROC lp("")
130 PRINT "A picture"
135 DIM p(7),h(159):b=128:FOR i=0 TO 7:p(i)=b:b=b/2:NEXT i
137 FOR x=0 TO 159:h(x)=INT(20+14*SIN(x/18)+5*SIN(x/6)):NEXT x
140 PROC lp(e$+"A"+CHR$(8))
150 FOR r=0 TO 4
160 PROC send(e$+"K"+CHR$(160)+CHR$(0))
170 FOR x=0 TO 159
180 y=h(x)-r*8:b=0:g=85+85*(x AND 1)
190 IF y<0 THEN b=g
200 IF y>=0 AND y<8 THEN b=p(y)+((p(y)-1) AND g)
210 PROC byte(b)
220 NEXT x
230 PROC lp("")
240 NEXT r
250 PROC lp(e$+"A"+CHR$(12))
260 PROC lp("")
270 PRINT "And this screen":PRINT
280 PRINT "CALL &BF00 prints what you see."
290 PRINT "PROC lp(t$) prints one line."
300 PRINT "Take both for your own programs."
310 FOR i=0 TO 68:READ v:POKE &BF00+i,v:NEXT i
320 CALL &BF00
330 PROC byte(12)
340 END
1000 DEF PROC lp(t$)
1010 PROC send(t$+CHR$(13)+CHR$(10))
1020 ENDPROC
1100 DEF PROC send(t$)
1110 LOCAL i
1120 FOR i=1 TO LEN(t$):PROC byte(ASC(MID$(t$,i,1))):NEXT i
1130 ENDPROC
1200 DEF PROC byte(b)
1210 REPEAT:UNTIL (IN(&50) AND 1)=0
1220 OUT &50,b:OUT &51,0
1230 ENDPROC
9010 DATA 33,0,56,6,24,197,229,243,125,211,17,124,211,17
9020 DATA 251,6,40,219,16,79,219,16,121,254,32,56,4,254
9030 DATA 127,56,2,62,32,205,57,191,16,235,62,13,205,57
9040 DATA 191,62,10,205,57,191,225,17,80,0,25,193,16,205
9050 DATA 201,245,219,80,15,56,251,241,211,80,211,81,201
