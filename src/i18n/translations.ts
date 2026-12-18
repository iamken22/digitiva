import type { Locale, ModuleId, TranslationStatus } from '../types/digitiva';

export interface TranslationDictionary {
  navigation: {
    home: string;
    about: string;
    services: string;
    projects: string;
    contact: string;
    startProject: string;
    backOffice: string;
    openMenu: string;
    closeMenu: string;
    switchLanguageLabel: string;
    targetCode: 'EN' | 'FR';
  };
  common: {
    loadingSite: string;
    loadErrorTitle: string;
    loadErrorSubtitle: string;
    allRightsReserved: string;
    close: string;
    save: string;
    cancel: string;
    edit: string;
    delete: string;
    create: string;
    refresh: string;
    searchPlaceholder: string;
    viewPublicSite: string;
    signOut: string;
    dismiss: string;
    backOfficeLabel: string;
  };
  servicesSection: {
    eyebrow: string;
    heading: string;
    subtext: string;
  };
  projectsSection: {
    allWork: string;
    emptyTitle: string;
    emptySubtitle: string;
    viewProject: string;
    wireframePlaceholder: string;
    projectImagePlaceholder: string;
    inquireSimilar: string;
    closeDetails: string;
  };
  contactSection: {
    eyebrow: string;
    locationLabel: string;
    locationUnconfirmedSuffix: string;
    emailLabel: string;
    emailUnconfirmed: string;
    phoneLabel: string;
    phoneUnconfirmed: string;
    officialChannels: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    emailFieldLabel: string;
    emailFieldPlaceholder: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    sendButton: string;
    sendingButton: string;
  };
  validation: {
    fullNameRequired: string;
    emailInvalid: string;
    subjectRequired: string;
    messageMinLength: string;
    submitErrorFallback: string;
  };
  auth: {
    publicWebsite: string;
    signInTitle: string;
    setupTitle: string;
    signInSubtitle: string;
    setupSubtitle: string;
    fullName: string;
    workEmail: string;
    password: string;
    passwordPlaceholder: string;
    setupCode: string;
    signInButton: string;
    createAdminButton: string;
    processing: string;
    authFailed: string;
  };
  admin: {
    groups: {
      insights: string;
      website: string;
      operations: string;
      governance: string;
    };
    modules: Record<ModuleId, string>;
    expandSidebar: string;
    collapseSidebar: string;
    languagePreference: string;
    frenchTab: string;
    englishTab: string;
    translationStatusLabel: string;
    statuses: Record<TranslationStatus, string>;
    accessDenied: string;
    overview: {
      publishedProjects: string;
      activeServicePoles: string;
      newRequests: string;
      inboundInquiries: string;
      openTasks: string;
      teamMembersActive: string;
      collectedRevenue: string;
      pendingSuffix: string;
      recentRequests: string;
      openInbox: string;
      noRequests: string;
      activeTasks: string;
      manageTasks: string;
      allTasksComplete: string;
      recentActivity: string;
      actor: string;
      module: string;
      action: string;
      summary: string;
      timestamp: string;
    };
  };
}

export const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  fr: {
    navigation: {
      home: 'Accueil',
      about: 'Qui sommes-nous',
      services: 'Nos services',
      projects: 'Nos réalisations',
      contact: 'Contact',
      startProject: 'Démarrer un projet',
      backOffice: 'Back-office',
      openMenu: 'Ouvrir le menu',
      closeMenu: 'Fermer le menu',
      switchLanguageLabel: 'Switch to English',
      targetCode: 'EN',
    },
    common: {
      loadingSite: 'Chargement du site DIGITIVA...',
      loadErrorTitle: 'Impossible de charger le contenu du site',
      loadErrorSubtitle: 'Veuillez actualiser la page.',
      allRightsReserved: 'Tous droits réservés.',
      close: 'Fermer',
      save: 'Enregistrer',
      cancel: 'Annuler',
      edit: 'Modifier',
      delete: 'Supprimer',
      create: 'Créer',
      refresh: 'Actualiser',
      searchPlaceholder: 'Rechercher...',
      viewPublicSite: 'Voir le site public',
      signOut: 'Déconnexion',
      dismiss: 'Fermer',
      backOfficeLabel: 'Back-office',
    },
    servicesSection: {
      eyebrow: 'NOS SERVICES',
      heading: 'Six pôles d’expertise pluridisciplinaires',
      subtext:
        'Des expertises ciblées reliant identité créative, ingénierie logicielle et communication stratégique.',
    },
    projectsSection: {
      allWork: 'Toutes les réalisations',
      emptyTitle: 'Aucun projet publié dans cette catégorie pour le moment.',
      emptySubtitle:
        'Sélectionnez un autre pôle de service ou publiez un projet depuis le Back-office DIGITIVA.',
      viewProject: 'Voir le projet',
      wireframePlaceholder: 'Maquette de présentation',
      projectImagePlaceholder: '[Image du projet]',
      inquireSimilar: 'Discuter d’un projet similaire',
      closeDetails: 'Fermer les détails du projet',
    },
    contactSection: {
      eyebrow: 'CONTACTEZ-NOUS',
      locationLabel: 'Localisation',
      locationUnconfirmedSuffix: '(Adresse à confirmer)',
      emailLabel: 'E-mail',
      emailUnconfirmed: 'Adresse e-mail officielle à confirmer',
      phoneLabel: 'Téléphone',
      phoneUnconfirmed: 'Numéro officiel à confirmer',
      officialChannels: 'Canaux officiels',
      fullNameLabel: 'Nom complet',
      fullNamePlaceholder: 'Votre nom complet',
      emailFieldLabel: 'Adresse e-mail',
      emailFieldPlaceholder: 'vous@organisation.com',
      subjectLabel: 'Objet',
      subjectPlaceholder: 'Demande de projet, partenariat ou conseil',
      messageLabel: 'Message',
      messagePlaceholder: 'Décrivez vos objectifs, votre contexte et votre calendrier souhaité.',
      sendButton: 'Envoyer le message',
      sendingButton: 'Envoi en cours...',
    },
    validation: {
      fullNameRequired: 'Veuillez saisir votre nom complet.',
      emailInvalid: 'Veuillez fournir une adresse e-mail valide.',
      subjectRequired: 'Veuillez indiquer l’objet de votre message.',
      messageMinLength: 'Veuillez rédiger un message d’au moins 10 caractères.',
      submitErrorFallback: 'Impossible d’envoyer votre message pour le moment.',
    },
    auth: {
      publicWebsite: 'Site public',
      signInTitle: 'Connexion au Back-office',
      setupTitle: 'Configuration initiale Administrateur',
      signInSubtitle: 'Accéder à la gestion et aux outils RBAC de DIGITIVA',
      setupSubtitle: 'Créer le premier compte Super Administrateur',
      fullName: 'Nom complet',
      workEmail: 'E-mail professionnel',
      password: 'Mot de passe',
      passwordPlaceholder: 'Minimum 8 caractères',
      setupCode: 'Code d’installation',
      signInButton: 'Se connecter au Back-office',
      createAdminButton: 'Créer le compte Super Admin',
      processing: 'Traitement...',
      authFailed: 'Échec de l’authentification.',
    },
    admin: {
      groups: {
        insights: 'Pilotage',
        website: 'Site web & Portfolio',
        operations: 'Opérations & CRM',
        governance: 'Finance & Gouvernance',
      },
      modules: {
        overview: 'Tableau de bord',
        analytics: 'Analytique',
        reports: 'Rapports',
        content: 'Gestion de contenu',
        services: 'Gestion des services',
        projects: 'Projets / Portfolio',
        clients: 'Gestion des clients',
        tasks: 'Gestion des tâches',
        team: 'Gestion de l’équipe',
        messages: 'Messages / Demandes',
        documents: 'Documents',
        finance: 'Gestion financière',
        users: 'Utilisateurs',
        roles: 'Rôles & Permissions',
        settings: 'Paramètres',
      },
      expandSidebar: 'Déplier le menu',
      collapseSidebar: 'Réduire le menu',
      languagePreference: 'Langue de l’interface',
      frenchTab: 'FRANÇAIS',
      englishTab: 'ENGLISH',
      translationStatusLabel: 'Traductions',
      statuses: {
        complete: 'Complet',
        partial: 'Partiel',
        missing: 'Manquant',
        draft: 'Brouillon',
      },
      accessDenied: 'Votre rôle ne dispose pas des autorisations requises pour ce module.',
      overview: {
        publishedProjects: 'Projets publiés',
        activeServicePoles: 'pôles de services actifs',
        newRequests: 'Nouvelles demandes',
        inboundInquiries: 'Demandes issues du site public',
        openTasks: 'Tâches ouvertes',
        teamMembersActive: 'membres actifs dans l’équipe',
        collectedRevenue: 'Revenus encaissés',
        pendingSuffix: 'en attente',
        recentRequests: 'Demandes de contact récentes',
        openInbox: 'Ouvrir la boîte',
        noRequests: 'Aucune demande de contact reçue pour le moment.',
        activeTasks: 'Tâches en cours',
        manageTasks: 'Gérer les tâches',
        allTasksComplete: 'Toutes les tâches planifiées sont terminées.',
        recentActivity: 'Activité récente de la plateforme',
        actor: 'Acteur',
        module: 'Module',
        action: 'Action',
        summary: 'Résumé',
        timestamp: 'Horodatage',
      },
    },
  },
  en: {
    navigation: {
      home: 'Home',
      about: 'Who We Are',
      services: 'Our Services',
      projects: 'Our Projects',
      contact: 'Contact',
      startProject: 'Start a Project',
      backOffice: 'Back Office',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      switchLanguageLabel: 'Passer en français',
      targetCode: 'FR',
    },
    common: {
      loadingSite: 'Loading DIGITIVA...',
      loadErrorTitle: 'Unable to load website content',
      loadErrorSubtitle: 'Please try refreshing the page.',
      allRightsReserved: 'All rights reserved.',
      close: 'Close',
      save: 'Save',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
      create: 'Create',
      refresh: 'Refresh',
      searchPlaceholder: 'Search...',
      viewPublicSite: 'View Public Site',
      signOut: 'Sign Out',
      dismiss: 'Dismiss',
      backOfficeLabel: 'Back Office',
    },
    servicesSection: {
      eyebrow: 'OUR SERVICES',
      heading: 'Six multidisciplinary areas of expertise',
      subtext:
        'Focused capabilities bridging creative identity, software engineering, and strategic communication.',
    },
    projectsSection: {
      allWork: 'All Work',
      emptyTitle: 'No published projects in this category yet.',
      emptySubtitle:
        'Select another service category or publish a project from the DIGITIVA Back Office.',
      viewProject: 'View Project',
      wireframePlaceholder: 'Wireframe placeholder',
      projectImagePlaceholder: '[Project image]',
      inquireSimilar: 'Inquire about a similar project',
      closeDetails: 'Close project details',
    },
    contactSection: {
      eyebrow: 'CONTACT US',
      locationLabel: 'Location',
      locationUnconfirmedSuffix: '(Address to be confirmed)',
      emailLabel: 'Email',
      emailUnconfirmed: 'Official email to be confirmed',
      phoneLabel: 'Phone',
      phoneUnconfirmed: 'Official phone number to be confirmed',
      officialChannels: 'Official channels',
      fullNameLabel: 'Full Name',
      fullNamePlaceholder: 'Your full name',
      emailFieldLabel: 'Email Address',
      emailFieldPlaceholder: 'you@organization.com',
      subjectLabel: 'Subject',
      subjectPlaceholder: 'Project inquiry, partnership, or consultation',
      messageLabel: 'Message',
      messagePlaceholder: 'Describe your objectives, context, and preferred timeline.',
      sendButton: 'Send Message',
      sendingButton: 'Sending...',
    },
    validation: {
      fullNameRequired: 'Please enter your full name.',
      emailInvalid: 'Please provide a valid email address.',
      subjectRequired: 'Please enter a subject.',
      messageMinLength: 'Please write a message of at least 10 characters.',
      submitErrorFallback: 'Unable to send your message right now.',
    },
    auth: {
      publicWebsite: 'Public Website',
      signInTitle: 'Back Office Sign In',
      setupTitle: 'First-Run Admin Setup',
      signInSubtitle: 'Access DIGITIVA agency management and RBAC tools',
      setupSubtitle: 'Claim the initial Super Administrator account',
      fullName: 'Full Name',
      workEmail: 'Work Email',
      password: 'Password',
      passwordPlaceholder: 'Minimum 8 characters',
      setupCode: 'Setup Code',
      signInButton: 'Sign In to Back Office',
      createAdminButton: 'Create Super Admin Account',
      processing: 'Processing...',
      authFailed: 'Authentication failed.',
    },
    admin: {
      groups: {
        insights: 'Insights',
        website: 'Website & Portfolio',
        operations: 'Operations & CRM',
        governance: 'Finance & Governance',
      },
      modules: {
        overview: 'Dashboard',
        analytics: 'Analytics',
        reports: 'Reports',
        content: 'Content Management',
        services: 'Services Management',
        projects: 'Projects / Portfolio',
        clients: 'Client Management',
        tasks: 'Task Management',
        team: 'Team Management',
        messages: 'Messages / Requests',
        documents: 'Documents',
        finance: 'Financial Management',
        users: 'User Management',
        roles: 'Roles & Permissions',
        settings: 'Settings',
      },
      expandSidebar: 'Expand sidebar',
      collapseSidebar: 'Collapse sidebar',
      languagePreference: 'Interface Language',
      frenchTab: 'FRANÇAIS',
      englishTab: 'ENGLISH',
      translationStatusLabel: 'Translations',
      statuses: {
        complete: 'Complete',
        partial: 'Partial',
        missing: 'Missing',
        draft: 'Draft',
      },
      accessDenied: 'Your role does not have access to this module.',
      overview: {
        publishedProjects: 'Published Projects',
        activeServicePoles: 'active service poles',
        newRequests: 'New Contact Requests',
        inboundInquiries: 'Inbound public inquiries',
        openTasks: 'Open Tasks',
        teamMembersActive: 'team members active',
        collectedRevenue: 'Collected Revenue',
        pendingSuffix: 'pending',
        recentRequests: 'Recent Contact Requests',
        openInbox: 'Open Inbox',
        noRequests: 'No contact requests submitted yet.',
        activeTasks: 'Active Delivery Tasks',
        manageTasks: 'Manage Tasks',
        allTasksComplete: 'All scheduled tasks are complete.',
        recentActivity: 'Recent Platform Activity',
        actor: 'Actor',
        module: 'Module',
        action: 'Action',
        summary: 'Summary',
        timestamp: 'Timestamp',
      },
    },
  },
};

export function getDict(locale: Locale): TranslationDictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES.fr;
}
