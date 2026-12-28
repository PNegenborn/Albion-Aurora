C     A drop falls in a pond. SQRT and COS take
C     time, so they are done once, for every
C     distance squared; the rest is whole
C     numbers. HI and LO keep what is in sight.
      PROGRAM RIPPLE
      INTEGER HI(0:127), LO(0:127), WAVE(0:260)
      INTEGER X, Y, D, INKS(4)
      DATA INKS /13,15,13,5/
      DO 10 I = 0, 260
         R = SQRT(REAL(I))*0.95
         WAVE(I) = NINT(44.*COS(R)/(1.+R/3.))
   10 CONTINUE
      DO 20 I = 0, 127
         HI(I) = 192
         LO(I) = -1
   20 CONTINUE
      CALL MODE(3)
      CALL BORDER(1)
C     36 rows, the one in front first
      DO 40 J = 0, 35
         CALL INK (INKS(MOD(J,4)+1))
         Y = J-18
         LAST = -1
         DO 30 I = 0, 88
            X = I-44
            D = MIN((X*X+3*Y*Y)/9, 260)
            NX = I+1+J
            NY = 168-J*3-WAVE(D)
            IF (NY.LT.HI(NX) .OR.
     +          NY.GT.LO(NX)) THEN
               IF (LAST.LT.0) THEN
                  CALL PLOT (NX, NY)
               ELSE
                  CALL DRAW (NX, NY)
               END IF
               LAST = NY
               HI(NX) = MIN(HI(NX),NY)
               LO(NX) = MAX(LO(NX),NY)
            ELSE
C              behind the rows in front of it
               LAST = -1
            END IF
   30    CONTINUE
   40 CONTINUE
      END
