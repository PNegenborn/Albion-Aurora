C     How many prime numbers are there below
C     8000? The old way: cross out the rest.
      PROGRAM PRIMES
      INTEGER TOP
      PARAMETER (TOP=4000)
      LOGICAL P(TOP)
      INTEGER I, J, N, T
C     only the odd ones: P(I) is for 2*I-1
      T = TIME()
      DO 10 I = 1, TOP
         P(I) = .TRUE.
   10 CONTINUE
      N = 1
      DO 30 I = 2, TOP
         IF (P(I)) THEN
            N = N+1
            DO 20 J = I+2*I-1, TOP, 2*I-1
               P(J) = .FALSE.
   20       CONTINUE
         END IF
   30 CONTINUE
      T = TIME()-T
      WRITE (*,40) 2*TOP, N, T/50.
   40 FORMAT (' BELOW',I6,':',I5,' PRIMES'/
     +        ' IN',F5.1,' SECONDS')
C     and the last ones of them
      N = 0
      DO 60 I = TOP, 1, -1
         IF (.NOT.P(I)) GOTO 60
         WRITE (*,50) 2*I-1
   50    FORMAT (I6,$)
         N = N+1
         IF (N.EQ.12) STOP
   60 CONTINUE
      END
