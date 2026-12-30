import React, { useState } from 'react';
import { type NickDisplayMode, type ProfileThemeId, type UserGender } from './Types';
import Settingsmodal from './Settingsmodal';
import Loginmodal from './Loginmodal';
import Emailmodal from './Emailmodal';
import Passmodal from './Passmodal';
import Biomodal from './Biomodal';
import Citymodal from './Citymodal';
import Gendermodal from './Gendermodal';
import Agemodal from './Agemodal';

interface Props {
  profileTheme: ProfileThemeId;
  currentEmail: string;
  login: string | null;
  city: string | null;
  gender: UserGender | null;
  birthDate: string | null;
  currentBioText: string;
  nickMode: NickDisplayMode;
  savingLogin: boolean;
  savingCity: boolean;
  savingGender: boolean;
  savingBirthDate: boolean;
  savingBio: boolean;
  savingNickMode: boolean;
  settingsOpen: boolean;
  bioOpen: boolean;
  cityOpen: boolean;
  genderOpen: boolean;
  ageOpen: boolean;
  onCloseSettings: () => void;
  onCloseBio: () => void;
  onCloseCity: () => void;
  onCloseGender: () => void;
  onCloseAge: () => void;
  onUpdateLogin: (login: string | null) => Promise<{ ok: boolean; error?: string }>;
  onUpdateCity: (city: string | null) => Promise<boolean>;
  onUpdateGender: (gender: UserGender | null) => Promise<boolean>;
  onUpdateBirthDate: (iso: string | null) => Promise<boolean>;
  onUpdateBio: (theme: ProfileThemeId, text: string) => Promise<boolean>;
  onUpdateNickMode: (mode: NickDisplayMode) => Promise<boolean>;
  onDeleteAccount: () => void;
}

export default function Profilemodals(props: Props) {
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [passModalOpen, setPassModalOpen] = useState(false);

  const hasChildModal = loginModalOpen || emailModalOpen || passModalOpen;

  return (
    <>
      <Settingsmodal
        open={props.settingsOpen}
        childOpen={hasChildModal}
        nickMode={props.nickMode}
        currentLogin={props.login}
        currentEmail={props.currentEmail}
        saving={props.savingNickMode}
        onClose={props.onCloseSettings}
        onSelectMode={props.onUpdateNickMode}
        onOpenLogin={() => setLoginModalOpen(true)}
        onOpenEmail={() => setEmailModalOpen(true)}
        onOpenPassword={() => setPassModalOpen(true)}
        onDeleteAccount={props.onDeleteAccount}
      />

      <Loginmodal
        open={loginModalOpen}
        currentLogin={props.login}
        saving={props.savingLogin}
        onClose={() => setLoginModalOpen(false)}
        onSave={props.onUpdateLogin}
      />

      <Emailmodal
        open={emailModalOpen}
        currentEmail={props.currentEmail}
        onClose={() => setEmailModalOpen(false)}
      />

      <Passmodal
        open={passModalOpen}
        onClose={() => setPassModalOpen(false)}
      />

      <Biomodal
        open={props.bioOpen}
        initialText={props.currentBioText}
        saving={props.savingBio}
        onClose={props.onCloseBio}
        onSave={(text) => props.onUpdateBio(props.profileTheme, text)}
        onClear={() => props.onUpdateBio(props.profileTheme, '')}
      />

      <Citymodal
        open={props.cityOpen}
        currentCity={props.city}
        saving={props.savingCity}
        onClose={props.onCloseCity}
        onSelect={props.onUpdateCity}
      />

      <Gendermodal
        open={props.genderOpen}
        currentGender={props.gender}
        saving={props.savingGender}
        onClose={props.onCloseGender}
        onSelect={props.onUpdateGender}
      />

      <Agemodal
        open={props.ageOpen}
        birthDate={props.birthDate}
        saving={props.savingBirthDate}
        onClose={props.onCloseAge}
        onSave={props.onUpdateBirthDate}
      />
    </>
  );
}
