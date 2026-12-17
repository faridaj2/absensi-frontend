import { Modal as HeroModal, useOverlayState } from '@heroui/react';

const SIZES = { sm: 'sm', md: 'md', lg: 'lg', xl: 'xl' };

const { Backdrop, Container, Dialog, Header, Heading, Body, Footer, CloseTrigger } = HeroModal;

export default function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }) {
  const state = useOverlayState({
    isOpen: !!open,
    onOpenChange: (isOpen) => {
      if (!isOpen) onClose?.();
    },
  });

  return (
    <HeroModal state={state}>
      <Backdrop>
        <Container size={SIZES[size] ?? 'md'} placement="center" scroll="inside">
          <Dialog>
            <Header>
              <Heading>{title}</Heading>
              {subtitle && <p className="text-xs text-text-muted">{subtitle}</p>}
              <CloseTrigger onPress={state.close} />
            </Header>
            <Body>{children}</Body>
            {footer && <Footer>{footer}</Footer>}
          </Dialog>
        </Container>
      </Backdrop>
    </HeroModal>
  );
}
