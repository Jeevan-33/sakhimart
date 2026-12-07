export const rs = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
export const when = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
