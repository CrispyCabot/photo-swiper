import { SignInScreen, type SignInScreenProps } from '@chrisbridewell/auth';

export function SignIn({ initialStep }: Pick<SignInScreenProps, 'initialStep'>) {
  return <SignInScreen appName="Photo Swiper" initialStep={initialStep ?? 'signIn'} />;
}
